/**
 * The lead dashboard: every dealer address, its leads, analytics and a watch list, behind a private link.
 *   GET    /adf/dashboard?key=<key>              the page (pages/adf-dashboard.html)
 * Its API, each call with header x-dashboard-key: <key>:
 *   GET    /adf/dashboard/api/leads?address=&status=&from=&to=&q=&offset=&limit=   one page of the lead log
 *   GET    /adf/dashboard/api/leads/<id>         one lead with its parsed fields, HighLevel payload and raw ADF
 *   POST   /adf/dashboard/api/leads/<id>/retry   posts a failed lead to its dealer's webhook again
 *   GET    /adf/dashboard/api/dealers            every dealer address
 *   PUT    /adf/dashboard/api/dealers            adds or edits one dealer ({..., original_address} when renaming)
 *   POST   /adf/dashboard/api/dealers/pause      {"address", "paused"}
 *   DELETE /adf/dashboard/api/dealers?address=   removes a paused dealer
 *   GET    /adf/dashboard/api/stats?from=&to=&offset=   analytics for a range (offset = getTimezoneOffset minutes)
 *   GET    /adf/dashboard/api/watch              quiet addresses, failed leads, unknown addresses, CRM sends
 *   POST   /adf/dashboard/api/ignored            {"address", "ignored"}: drop a former client's address, or stop dropping it
 *   GET    /adf/dashboard/api/test               the sample lead the test form starts with
 *   POST   /adf/dashboard/api/test               {"xml", "from", "subject", "address"}: a dry run of ADF or a plain-text lead email, nothing is sent
 *
 * The key is made by the router and read from GET /adf/admin/dashboard; rotating it there retires the old link.
 */
import PAGE from '../../../pages/adf-dashboard.html';
import { readJsonBody } from '../leadwatch/routes';
import type { Env } from '../types';
import { dryRun, SAMPLE_ADF, SAMPLE_FROM } from './dryrun';
import { field, json, keyMatches, saveDealerFromBody } from './http';
import { extractAdf, unescapeHtml } from './parse';
import { routerStub } from './stubs';
import { bodyText } from './text';
import { LEAD_STATUSES, type LeadStatus } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_PAGE = 50;
const DEFAULT_STATS_DAYS = 30;
const MAX_TEST_BYTES = 200_000;
const LEAD_ID = /^[0-9a-f-]{36}$/;

const page = (): Response =>
	new Response(PAGE, {
		headers: {
			'content-type': 'text/html; charset=utf-8',
			'cache-control': 'no-store',
			'referrer-policy': 'no-referrer',
			'x-robots-tag': 'noindex, nofollow'
		}
	});

const notFound = (): Response => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });

function numberParam(url: URL, name: string, fallback: number): number {
	const raw = url.searchParams.get(name);
	if (raw === null || raw.trim() === '') return fallback;
	const value = Number(raw);
	return Number.isFinite(value) ? value : fallback;
}

const statusParam = (url: URL): LeadStatus | '' => {
	const raw = url.searchParams.get('status') ?? '';
	return (LEAD_STATUSES as readonly string[]).includes(raw) ? (raw as LeadStatus) : '';
};

async function handleApi(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	const router = routerStub(env);
	const [section = '', id = '', action = ''] = parts;
	const method = request.method;

	if (section === 'leads') {
		if (parts.length === 1 && method === 'GET') {
			const now = Date.now();
			return json(
				200,
				await router.queryLeads({
					address: (url.searchParams.get('address') ?? '').trim().toLowerCase(),
					status: statusParam(url),
					from: numberParam(url, 'from', 0),
					to: numberParam(url, 'to', now + DAY_MS),
					search: (url.searchParams.get('q') ?? '').slice(0, 100),
					offset: numberParam(url, 'offset', 0),
					limit: numberParam(url, 'limit', DEFAULT_PAGE)
				})
			);
		}
		if (!LEAD_ID.test(id)) return json(404, { error: 'not found' });
		if (parts.length === 2 && method === 'GET') {
			const lead = await router.leadDetail(id);
			return lead ? json(200, { lead }) : json(404, { error: 'lead not found' });
		}
		if (parts.length === 3 && action === 'retry' && method === 'POST') {
			const result = await router.retry(id);
			return typeof result === 'string' ? json(409, { error: result }) : json(200, { lead: result });
		}
		return json(404, { error: 'not found' });
	}

	if (section === 'dealers') {
		if (parts.length === 1 && method === 'GET') return json(200, { dealers: await router.dealers() });
		if (parts.length === 1 && method === 'PUT') {
			const body = await readJsonBody(request);
			return body ? saveDealerFromBody(router, body) : json(400, { error: 'send the dealer as JSON' });
		}
		if (parts.length === 1 && method === 'DELETE') {
			const outcome = await router.deleteDealer((url.searchParams.get('address') ?? '').trim().toLowerCase());
			if (outcome === 'deleted') return json(200, { status: outcome });
			return json(outcome === 'not_found' ? 404 : 409, { error: outcome === 'not_found' ? 'dealer not found' : 'pause the dealer before deleting it' });
		}
		if (parts.length === 2 && id === 'pause' && method === 'POST') {
			const body = await readJsonBody(request);
			if (!body || typeof body.paused !== 'boolean') return json(400, { error: 'send {"address", "paused": true|false}' });
			const dealer = await router.setPaused(field(body, 'address').toLowerCase(), body.paused);
			return dealer ? json(200, { dealer }) : json(404, { error: 'dealer not found' });
		}
		return json(404, { error: 'not found' });
	}

	if (section === 'stats' && parts.length === 1 && method === 'GET') {
		const now = Date.now();
		const to = numberParam(url, 'to', now + DAY_MS);
		const from = numberParam(url, 'from', now - DEFAULT_STATS_DAYS * DAY_MS);
		return json(200, await router.stats(from, to, Math.round(numberParam(url, 'offset', 0))));
	}

	if (section === 'watch' && parts.length === 1 && method === 'GET') return json(200, await router.watch());

	if (section === 'ignored' && parts.length === 1 && method === 'POST') {
		const body = await readJsonBody(request);
		const address = body ? field(body, 'address').toLowerCase() : '';
		if (!body || !address.endsWith('@leads.rockstarcrm.app') || typeof body.ignored !== 'boolean') return json(400, { error: 'send {"address", "ignored": true|false}' });
		const ignored = await router.setIgnored(address, body.ignored);
		return ignored ? json(200, { ignored }) : json(409, { error: 'a dealer owns this address; pause or delete the dealer instead' });
	}

	if (section === 'test' && parts.length === 1) {
		if (method === 'GET') return json(200, { xml: SAMPLE_ADF, from: SAMPLE_FROM });
		if (method !== 'POST') return json(405, { error: 'method not allowed' });
		if (Number(request.headers.get('content-length') ?? 0) > MAX_TEST_BYTES) return json(413, { error: 'too large' });
		const body = await readJsonBody(request);
		if (!body) return json(400, { error: 'send {"xml", "from", "subject", "address"}' });
		const pasted = field(body, 'xml');
		const xml = pasted ? (extractAdf(pasted) ?? extractAdf(unescapeHtml(pasted))) : SAMPLE_ADF;
		const address = field(body, 'address').toLowerCase();
		const dealer = address ? ((await router.dealers()).find(d => d.address === address) ?? null) : null;
		try {
			const text = /<[a-z][^>]*>/i.test(pasted) ? bodyText({ to: [], from: '', subject: '', text: '', html: pasted, attachments: [] }) : pasted;
			return json(200, { result: dryRun({ xml, text, from: field(body, 'from') || SAMPLE_FROM, subject: field(body, 'subject'), dealer }) });
		} catch (error) {
			return json(422, { error: `This lead could not be read: ${error instanceof Error ? error.message : String(error)}` });
		}
	}

	return json(404, { error: 'not found' });
}

export async function handleDashboard(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	const key = await routerStub(env).dashboardKey();
	if (parts.length === 0) {
		if (request.method !== 'GET') return json(405, { error: 'method not allowed' });
		return keyMatches(url.searchParams.get('key'), key) ? page() : notFound();
	}
	if (parts[0] !== 'api') return notFound();
	if (!keyMatches(request.headers.get('x-dashboard-key'), key)) return json(401, { error: 'this dashboard link is not valid any more' });
	return handleApi(request, env, parts.slice(1), url);
}
