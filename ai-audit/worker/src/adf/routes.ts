/**
 * ADF lead routes.
 *   POST /adf/inbound/<ADF_INBOUND_KEY>          SendGrid Inbound Parse posts every lead email here
 *   POST /adf/crm/<location>/ping                {"contact_id"}  (x-adf-key: ADF_KEY) from the dealer's workflows
 *   GET  /adf/admin/dealers                      every dealer address        (x-admin-key: ADMIN_KEY)
 *   PUT  /adf/admin/dealers                      adds or updates one dealer  (x-admin-key)
 *   GET  /adf/admin/log?address=&limit=          the newest lead emails      (x-admin-key)
 *   POST /adf/admin/crm/<location>/<contact>     sends that customer to the dealer's CRM now (x-admin-key)
 *
 * Lead emails for an address whose dealer is still handled by the old AWS intake, or that no dealer here owns, are
 * relayed to ADF_AWS_RELAY_URL byte for byte, so dealers move over one at a time without anyone's address changing.
 * When the relay fails the post is answered 502, and SendGrid retries it later.
 */
import { sameText } from '../admin';
import { readJsonBody } from '../leadwatch/routes';
import type { Env } from '../types';
import { addresses, fromMime, fromSendGrid } from './mail';
import { crmStub, routerStub } from './stubs';
import type { AdfDealer, InboundEmail } from './types';

const LOCATION_ID = /^[A-Za-z0-9]{10,40}$/;
const CONTACT_ID = /^[A-Za-z0-9]{10,40}$/;
const LEAD_ADDRESS = /^[a-z0-9._%+-]+@leads\.rockstarcrm\.app$/;
const WEBHOOK = /^https:\/\/services\.leadconnectorhq\.com\/hooks\/[A-Za-z0-9]+\/webhook-trigger\/[A-Za-z0-9-]+$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
/** SendGrid posts up to 30 MB; a lead email is a few KB, so anything this size is not a lead. */
const MAX_INBOUND_BYTES = 10_000_000;
const DEFAULT_LOG_ROWS = 100;

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const keyMatches = (given: string | null, expected: string | undefined): boolean => Boolean(expected && given && sameText(given, expected));

const field = (body: Record<string, unknown>, name: string): string => (typeof body[name] === 'string' ? body[name].trim() : '');

/** A dealer from the admin PUT body, or the list of what is wrong with it. */
export function readDealer(body: Record<string, unknown>): AdfDealer | string[] {
	const address = field(body, 'address').toLowerCase();
	const handler = field(body, 'handler');
	const crmEmail = field(body, 'crm_email');
	const quiet = typeof body.quiet_hours === 'number' ? body.quiet_hours : 0;
	const problems = [
		LEAD_ADDRESS.test(address) ? '' : 'address must be <name>@leads.rockstarcrm.app',
		field(body, 'name') ? '' : 'name is required',
		LOCATION_ID.test(field(body, 'location_id')) ? '' : 'location_id must be the HighLevel sub-account id',
		WEBHOOK.test(field(body, 'webhook')) ? '' : 'webhook must be a HighLevel inbound webhook URL',
		handler === 'cloudflare' || handler === 'aws' ? '' : 'handler must be "cloudflare" or "aws"',
		!crmEmail || EMAIL.test(crmEmail) ? '' : 'crm_email does not look like an email address',
		Number.isInteger(quiet) && quiet >= 0 && quiet <= 24 * 14 ? '' : 'quiet_hours must be a whole number from 0 to 336'
	].filter(Boolean);
	if (problems.length) return problems;
	return {
		address,
		name: field(body, 'name'),
		location_id: field(body, 'location_id'),
		webhook: field(body, 'webhook'),
		handler: handler === 'cloudflare' ? 'cloudflare' : 'aws',
		crm_email: crmEmail,
		crm_vendor_code: field(body, 'crm_vendor_code'),
		quiet_hours: quiet
	};
}

/** Hands a lead email to the router when its dealer is handled here. Returns null when it belongs to the old intake. */
async function route(env: Env, email: InboundEmail): Promise<Response | null> {
	const router = routerStub(env);
	const dealer = await router.dealerFor(email.to);
	if (!dealer || dealer.handler !== 'cloudflare') return null;
	const row = await router.receive(email, dealer);
	return json(200, { status: row.status, reason: row.reason });
}

async function relayToAws(env: Env, body: ArrayBuffer, contentType: string): Promise<Response> {
	if (!env.ADF_AWS_RELAY_URL) return json(200, { status: 'skipped', reason: 'no dealer here owns this address and no relay is set' });
	try {
		const response = await fetch(env.ADF_AWS_RELAY_URL, { method: 'POST', headers: { 'content-type': contentType }, body });
		if (response.ok) return json(200, { status: 'relayed' });
		console.error('adf: relay to AWS answered', response.status);
	} catch (error) {
		console.error('adf: relay to AWS failed', error);
	}
	return json(502, { error: 'relay to the old intake failed, retry later' });
}

async function handleInbound(request: Request, env: Env): Promise<Response> {
	const contentType = request.headers.get('content-type') ?? '';
	const body = await request.arrayBuffer();
	if (body.byteLength > MAX_INBOUND_BYTES) return json(413, { error: 'too large' });
	let email: InboundEmail;
	try {
		email = await fromSendGrid(await new Request(request.url, { method: 'POST', headers: { 'content-type': contentType }, body }).formData());
	} catch {
		return json(400, { error: 'expected a SendGrid Inbound Parse form' });
	}
	return (await route(env, email)) ?? relayToAws(env, body, contentType);
}

async function handleAdmin(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (!keyMatches(request.headers.get('x-admin-key'), env.ADMIN_KEY)) return json(401, { error: 'admin key required' });
	const router = routerStub(env);
	if (parts.length === 1 && parts[0] === 'dealers') {
		if (request.method === 'GET') return json(200, { dealers: await router.dealers() });
		if (request.method !== 'PUT') return json(405, { error: 'method not allowed' });
		const body = await readJsonBody(request);
		if (!body) return json(400, { error: 'send the dealer as JSON' });
		const dealer = readDealer(body);
		if (Array.isArray(dealer)) return json(400, { error: dealer.join('; ') });
		return json(200, { dealer: await router.saveDealer(dealer) });
	}
	if (parts.length === 1 && parts[0] === 'log' && request.method === 'GET') {
		const address = (url.searchParams.get('address') ?? '').trim().toLowerCase();
		const limit = Number(url.searchParams.get('limit') ?? DEFAULT_LOG_ROWS);
		return json(200, { leads: await router.log(address, Number.isFinite(limit) ? limit : DEFAULT_LOG_ROWS) });
	}
	const [section, locationId = '', contactId = ''] = parts;
	if (parts.length === 3 && section === 'crm' && request.method === 'POST' && LOCATION_ID.test(locationId) && CONTACT_ID.test(contactId)) {
		return json(200, await crmStub(env, locationId, contactId).ping(locationId, contactId, true));
	}
	return json(404, { error: 'not found' });
}

async function handlePing(request: Request, env: Env, locationId: string): Promise<Response> {
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
	if (!keyMatches(request.headers.get('x-adf-key'), env.ADF_KEY)) return json(401, { error: 'key required' });
	const body = await readJsonBody(request);
	const contactId = body ? field(body, 'contact_id') : '';
	if (!CONTACT_ID.test(contactId)) return json(400, { error: 'send {"contact_id": "..."}' });
	if (!(await routerStub(env).dealerAt(locationId))?.crm_email) return json(200, { status: 'no_crm' });
	return json(200, { status: 'scheduled', ...(await crmStub(env, locationId, contactId).ping(locationId, contactId)) });
}

export async function handleAdf(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (parts[0] === 'inbound' && parts.length === 2) {
		if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
		if (!keyMatches(parts[1] ?? '', env.ADF_INBOUND_KEY)) return json(404, { error: 'not found' });
		return handleInbound(request, env);
	}
	if (parts[0] === 'crm' && parts.length === 3 && parts[2] === 'ping' && LOCATION_ID.test(parts[1] ?? '')) return handlePing(request, env, parts[1] ?? '');
	if (parts[0] === 'admin') return handleAdmin(request, env, parts.slice(1), url);
	return json(404, { error: 'not found' });
}

/**
 * Lead emails that reach Cloudflare Email Routing directly, once the leads domain's MX points at Cloudflare. Until a
 * dealer is switched to "cloudflare" its leads still go to the old intake through SendGrid, so this only rejects.
 */
export async function handleLeadEmail(message: ForwardableEmailMessage, env: Env): Promise<void> {
	const raw = await new Response(message.raw).arrayBuffer();
	const email = await fromMime(raw, message.to, message.from);
	const routed = await route(env, email);
	if (!routed) message.setReject(`No dealer handles ${addresses(message.to).join(', ') || 'this address'}`);
}
