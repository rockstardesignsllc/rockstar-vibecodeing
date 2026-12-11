/**
 * ADF lead routes.
 *   POST /adf/inbound/<ADF_INBOUND_KEY>          SendGrid Inbound Parse posts every lead email here
 *   POST /adf/crm/<location>/ping                {"contact_id", "event"}  (x-adf-key: ADF_KEY) from the dealer's workflows: event
 *                                                "message" on every customer reply (AI summary 15 quiet minutes later), "complete"
 *                                                (the default) when a conversation is complete (summary, the dealer's CRM, and
 *                                                the summary email to the dealer row's summary_emails managers)
 *   POST /adf/crm/<location>/first-touch         {"contact_id"}  (x-adf-key) from the dealer's intake workflow once a new lead's contact
 *                                                exists: emails the customer the first touch, sends the CRM a "first response
 *                                                sent" ADF update, and writes the text to contact.first_touch_sms for the
 *                                                workflow to send. Once per contact; needs the dealer row's first-touch settings.
 *   GET  /adf/admin/dealers                      every dealer address        (x-admin-key: ADMIN_KEY)
 *   PUT  /adf/admin/dealers                      adds or updates one dealer  (x-admin-key)
 *   GET  /adf/admin/log?address=&limit=          the newest lead emails      (x-admin-key)
 *   POST /adf/admin/crm/<location>/<contact>     sends that customer to the dealer's CRM now (x-admin-key)
 *   GET  /adf/admin/crm                          per dealer: HighLevel token present, and the CRM address a send would use (x-admin-key)
 *   GET  /adf/admin/dashboard                    the lead dashboard's private link          (x-admin-key)
 *   POST /adf/admin/dashboard/rotate             a new private link; the old one stops working (x-admin-key)
 *   GET  /adf/dashboard?key=<dashboard key>      the lead dashboard page, see dashboard.ts for its API
 *
 * An email for a dealer handled here that holds no readable lead is logged as failed (email kept) and Mat is told.
 * Lead emails for an address whose dealer is still handled by the old AWS intake, or that no dealer here owns, are
 * relayed to ADF_AWS_RELAY_URL byte for byte, so dealers move over one at a time without anyone's address changing.
 * When the relay fails the post is answered 502, and SendGrid retries it later. Relayed emails are logged as well, so
 * the lead dashboard shows every dealer. A paused dealer's emails are logged as skipped and go nowhere.
 */
import { notifyMat } from '../coachdemo';
import { escape } from '../onboard/emails';
import { isContactGone } from '../highlevel';
import { readJsonBody } from '../leadwatch/routes';
import type { Env } from '../types';
import { crmAddress } from './crm';
import { handleDashboard } from './dashboard';
import { CONTACT_ID, LOCATION_ID, field, json, keyMatches, saveDealerFromBody } from './http';
import { addresses, findAdf, fromMime, fromSendGrid } from './mail';
import { leadAddressOf } from './rules';
import { crmStub, routerStub } from './stubs';
import { textLead } from './text';
import type { AdfDealer, InboundEmail, LeadStatus } from './types';

/** SendGrid posts up to 30 MB; a lead email is a few KB, so anything this size is not a lead. */
const MAX_INBOUND_BYTES = 10_000_000;
const DEFAULT_LOG_ROWS = 100;

/**
 * Handles a lead email when its dealer is paused or handled here. Returns null when it belongs to the old intake
 * (or to no dealer), for the caller to relay.
 */
async function route(env: Env, email: InboundEmail): Promise<{ response: Response | null; dealer: AdfDealer | null }> {
	const router = routerStub(env);
	const dealer = await router.dealerFor(email.to);
	if (!dealer && (await router.isIgnored(leadAddressOf(email.to)))) return { response: json(200, { status: 'skipped', reason: 'ignored address' }), dealer };
	if (dealer?.paused) {
		const row = await router.logPassThrough(email, dealer, 'skipped', 'dealer is paused');
		return { response: json(200, { status: row.status, reason: row.reason }), dealer };
	}
	if (!dealer || dealer.handler !== 'cloudflare') return { response: null, dealer };
	if (!findAdf(email) && !textLead(email)) return { response: await unreadable(env, email, dealer), dealer };
	const row = await router.receive(email, dealer);
	return { response: json(200, { status: row.status, reason: row.reason }), dealer };
}

/**
 * An email for a dealer handled here that holds no lead this parser can read. It is logged as failed with the whole
 * email kept, so it can be read on the dashboard and read again once the parser learns its format, and Mat is told.
 * It is answered 200 because a SendGrid retry would bring the same unreadable email back.
 */
async function unreadable(env: Env, email: InboundEmail, dealer: AdfDealer): Promise<Response> {
	const reason = 'no lead found in this email; the email is kept on the dashboard';
	const row = await routerStub(env).logPassThrough(email, dealer, 'failed', reason);
	if (row.attempts === 0) {
		try {
			await notifyMat(
				env,
				`ADF leads: an email for ${dealer.name} had no lead the parser could read`,
				`<div style="font-family:Arial,sans-serif;font-size:15px;color:#111"><p>An email to ${escape(dealer.address)} from ${escape(email.from)} (subject "${escape(email.subject)}") holds no ADF or plain-text lead the new parser can read, so nothing went to HighLevel.</p><p>The whole email is kept on the lead dashboard as a failed lead. If it is a real lead, enter it by hand and send it over so the parser can learn its format.</p></div>`
			);
		} catch (error) {
			console.error('adf: unreadable email alert failed', dealer.address, error);
		}
	}
	return json(200, { status: row.status, reason: row.reason });
}

/** Logging a relayed email must never turn a relay that worked into an error, or SendGrid would send the lead twice. */
async function logRelay(env: Env, email: InboundEmail, dealer: AdfDealer | null, status: LeadStatus, reason: string): Promise<void> {
	try {
		await routerStub(env).logPassThrough(email, dealer, status, reason);
	} catch (error) {
		console.error('adf: could not log a relayed email', error);
	}
}

async function relayToAws(env: Env, email: InboundEmail, dealer: AdfDealer | null, body: ArrayBuffer, contentType: string): Promise<Response> {
	const owner = dealer ? 'on the old AWS intake' : 'no dealer here owns this address';
	if (!env.ADF_AWS_RELAY_URL) {
		await logRelay(env, email, dealer, 'skipped', `${owner} and no relay is set`);
		return json(200, { status: 'skipped', reason: `${owner} and no relay is set` });
	}
	let problem = '';
	try {
		const response = await fetch(env.ADF_AWS_RELAY_URL, { method: 'POST', headers: { 'content-type': contentType }, body });
		/** The old intake answers 404 for an address its dealer table lacks; a retry can never succeed, so the email is dropped as it always was. */
		if (response.status === 404 && !dealer) {
			await logRelay(env, email, dealer, 'skipped', 'no dealer owns this address here or on the old AWS intake');
			return json(200, { status: 'skipped', reason: 'unknown address' });
		}
		if (!response.ok) problem = `old intake answered ${response.status}`;
	} catch (error) {
		problem = error instanceof Error ? error.message : String(error);
	}
	if (!problem) {
		await logRelay(env, email, dealer, 'relayed', `relayed to AWS: ${owner}`);
		return json(200, { status: 'relayed' });
	}
	console.error('adf: relay to AWS failed', problem);
	await logRelay(env, email, dealer, 'failed', `relay to AWS failed, SendGrid will retry: ${problem}`);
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
	const { response, dealer } = await route(env, email);
	return response ?? relayToAws(env, email, dealer, body, contentType);
}

async function handleAdmin(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (!keyMatches(request.headers.get('x-admin-key'), env.ADMIN_KEY)) return json(401, { error: 'admin key required' });
	const router = routerStub(env);
	if (parts.length === 1 && parts[0] === 'dealers') {
		if (request.method === 'GET') return json(200, { dealers: await router.dealers() });
		if (request.method !== 'PUT') return json(405, { error: 'method not allowed' });
		const body = await readJsonBody(request);
		if (!body) return json(400, { error: 'send the dealer as JSON' });
		return saveDealerFromBody(router, body);
	}
	if (parts.length === 1 && parts[0] === 'log' && request.method === 'GET') {
		const address = (url.searchParams.get('address') ?? '').trim().toLowerCase();
		const limit = Number(url.searchParams.get('limit') ?? DEFAULT_LOG_ROWS);
		return json(200, { leads: await router.log(address, Number.isFinite(limit) ? limit : DEFAULT_LOG_ROWS) });
	}
	if (parts[0] === 'dashboard' && (parts.length === 1 || (parts.length === 2 && parts[1] === 'rotate'))) {
		const rotate = parts.length === 2;
		if (rotate ? request.method !== 'POST' : request.method !== 'GET') return json(405, { error: 'method not allowed' });
		const key = await router.dashboardKey(rotate);
		return json(200, { url: `${url.origin}/adf/dashboard?key=${encodeURIComponent(key)}` });
	}
	if (parts.length === 1 && parts[0] === 'crm' && request.method === 'GET') {
		const rows = await Promise.all(
			(await router.dealers()).map(async dealer => {
				const access = await env.DEALER_COACH.get(env.DEALER_COACH.idFromName(dealer.location_id)).leadWatchAccess();
				return { address: dealer.address, location_id: dealer.location_id, token: Boolean(access), crm: await crmAddress(access, dealer) };
			})
		);
		return json(200, { dealers: rows });
	}
	const [section, locationId = '', contactId = ''] = parts;
	if (parts.length === 3 && section === 'crm' && request.method === 'POST' && LOCATION_ID.test(locationId) && CONTACT_ID.test(contactId)) {
		return json(200, await crmStub(env, locationId, contactId).ping(locationId, contactId, 'complete', true));
	}
	return json(404, { error: 'not found' });
}

async function handlePing(request: Request, env: Env, locationId: string): Promise<Response> {
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
	if (!keyMatches(request.headers.get('x-adf-key'), env.ADF_KEY)) return json(401, { error: 'key required' });
	const body = await readJsonBody(request);
	const contactId = body ? field(body, 'contact_id') : '';
	if (!CONTACT_ID.test(contactId)) return json(400, { error: 'send {"contact_id": "...", "event": "message" | "complete"}' });
	const event = body ? field(body, 'event') || 'complete' : 'complete';
	if (event !== 'message' && event !== 'complete') return json(400, { error: 'event must be "message" or "complete"' });
	if (!(await routerStub(env).dealerAt(locationId))) return json(200, { status: 'not_set_up' });
	return json(200, { status: 'scheduled', event, ...(await crmStub(env, locationId, contactId).ping(locationId, contactId, event)) });
}

async function handleFirstTouch(request: Request, env: Env, locationId: string): Promise<Response> {
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
	if (!keyMatches(request.headers.get('x-adf-key'), env.ADF_KEY)) return json(401, { error: 'key required' });
	const body = await readJsonBody(request);
	const contactId = body ? field(body, 'contact_id') : '';
	if (!CONTACT_ID.test(contactId)) return json(400, { error: 'send {"contact_id": "..."}' });
	const dealer = await routerStub(env).dealerAt(locationId);
	if (!dealer?.first_touch_calendar_id) return json(200, { status: 'not_set_up' });
	try {
		return json(200, await crmStub(env, locationId, contactId).firstTouch(locationId, contactId));
	} catch (error) {
		if (isContactGone(error)) return json(200, { status: 'contact_gone' });
		const reason = error instanceof Error ? error.message : String(error);
		console.error('adf first touch failed', locationId, contactId, reason);
		await notifyMat(
			env,
			`First-touch email failed at ${dealer.name}`,
			`<div style="font-family:Arial,sans-serif;font-size:15px;color:#111"><p>The first-touch email for HighLevel contact ${contactId} at ${dealer.name} did not go out.</p><p>Error: ${reason.replace(/</g, '&lt;')}</p></div>`
		);
		return json(502, { error: 'first touch failed' });
	}
}

export async function handleAdf(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (parts[0] === 'inbound' && parts.length === 2) {
		if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
		if (!keyMatches(parts[1] ?? '', env.ADF_INBOUND_KEY)) return json(404, { error: 'not found' });
		return handleInbound(request, env);
	}
	if (parts[0] === 'crm' && parts.length === 3 && parts[2] === 'ping' && LOCATION_ID.test(parts[1] ?? '')) return handlePing(request, env, parts[1] ?? '');
	if (parts[0] === 'crm' && parts.length === 3 && parts[2] === 'first-touch' && LOCATION_ID.test(parts[1] ?? '')) return handleFirstTouch(request, env, parts[1] ?? '');
	if (parts[0] === 'admin') return handleAdmin(request, env, parts.slice(1), url);
	if (parts[0] === 'dashboard') return handleDashboard(request, env, parts.slice(1), url);
	return json(404, { error: 'not found' });
}

/**
 * Lead emails that reach Cloudflare Email Routing directly, once the leads domain's MX points at Cloudflare. Until a
 * dealer is switched to "cloudflare" its leads still go to the old intake through SendGrid, so this only rejects.
 */
export async function handleLeadEmail(message: ForwardableEmailMessage, env: Env): Promise<void> {
	const raw = await new Response(message.raw).arrayBuffer();
	const email = await fromMime(raw, message.to, message.from);
	const { response } = await route(env, email);
	if (!response) message.setReject(`No dealer handles ${addresses(message.to).join(', ') || 'this address'}`);
}
