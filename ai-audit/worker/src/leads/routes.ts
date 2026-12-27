/**
 * Live lead source widget for a dealership's HighLevel dashboard (Embed element, by URL).
 *   GET /leads/<location>?key=<view key>                     the widget page
 *   GET /leads/<location>/data?key=<view key>&month=YYYY-MM  one month of leads by source, as JSON
 *   GET /leads/<location>/sold?key=<view key>                the sold report page (same page, sold view)
 *   GET /leads/<location>/sold/data?key=<view key>&month=YYYY-MM  one month of confirmed sales, as JSON
 *
 * The view key is the dealership's Call Coach dashboard key, so a dealership must be saved in Call Coach first; its
 * token stays in the Worker and never reaches the page. Results are cached briefly so a busy dashboard doesn't page
 * through HighLevel on every load.
 */
import type { DealerCoach } from '../coach/dealer';
import { HighLevelError } from '../highlevel';
import type { Env } from '../types';
import WIDGET_PAGE from '../../../pages/lead-source-widget.html';
import { dealerLook } from './dealers';
import { buildReport, buildSoldReport } from './report';

const LOCATION_ID = /^[A-Za-z0-9]{10,40}$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
/** The month in progress changes as leads arrive; finished months barely change. */
const CURRENT_MONTH_TTL_SECONDS = 10 * 60;
const PAST_MONTH_TTL_SECONDS = 6 * 60 * 60;

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const page = (): Response =>
	new Response(WIDGET_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });

const dealer = (env: Env, locationId: string): DurableObjectStub<DealerCoach> => env.DEALER_COACH.get(env.DEALER_COACH.idFromName(locationId));

type View = 'sources' | 'sold';

const BUILDERS = { sources: buildReport, sold: buildSoldReport };

/** Cache entries are keyed by view, sub-account and month only, after the view key has been checked. */
const cacheKey = (view: View, locationId: string, month: string): Request => new Request(`https://lead-source-cache.internal/${view}/${locationId}/${month || 'current'}`);

async function data(env: Env, ctx: ExecutionContext, view: View, locationId: string, key: string, month: string): Promise<Response> {
	const access = await dealer(env, locationId).access(key);
	if (!access) return json(404, { error: 'not found' });
	const cache = caches.default;
	const cachedKey = cacheKey(view, locationId, month);
	const cached = await cache.match(cachedKey);
	if (cached) return new Response(cached.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
	try {
		const report = await BUILDERS[view](access, dealerLook(locationId), month || null);
		const body = JSON.stringify(report);
		const ttl = report.partial ? CURRENT_MONTH_TTL_SECONDS : PAST_MONTH_TTL_SECONDS;
		ctx.waitUntil(cache.put(cachedKey, new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `max-age=${ttl}` } })));
		return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
	} catch (error) {
		console.error('lead report failed', view, locationId, error);
		const status = error instanceof HighLevelError && (error.status === 401 || error.status === 403) ? 403 : 502;
		return json(status, {
			error: status === 403 ? 'The dealership’s HighLevel token can’t read this data. It needs the opportunities and contacts read scopes.' : 'HighLevel didn’t answer. Try again in a minute.'
		});
	}
}

export async function handleLeads(request: Request, env: Env, ctx: ExecutionContext, parts: string[], url: URL): Promise<Response> {
	if (request.method !== 'GET') return json(405, { error: 'method not allowed' });
	const [locationId, ...rest] = parts;
	if (!locationId || !LOCATION_ID.test(locationId)) return json(404, { error: 'not found' });
	const view: View = rest[0] === 'sold' ? 'sold' : 'sources';
	const action = (view === 'sold' ? rest.slice(1) : rest).join('/');
	if (!action) return page();
	if (action !== 'data') return json(404, { error: 'not found' });
	const month = url.searchParams.get('month') ?? '';
	if (month && !MONTH.test(month)) return json(400, { error: 'month must look like 2026-11' });
	return data(env, ctx, view, locationId, url.searchParams.get('key') ?? '', month);
}
