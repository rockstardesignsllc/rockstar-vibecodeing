/**
 * New client onboarding routes. Both live under paths Cloudflare Access already guards on the Call Coach address.
 *   GET  /coach/setup/onboard/<id>?t=           the review page (pages/onboard-review.html)
 *   GET  /coach/admin/onboard/<id>?t=           the signup, its staff, snapshots and duplicate check
 *   POST /coach/admin/onboard/<id>/approve      {t, location, snapshot_id, users, allow_duplicate, deal_desk?}
 *   POST /coach/admin/onboard/<id>/deal-desk    {t, deal_desk}  orders the Deal Desk after the sub-account exists
 *   POST /coach/admin/onboard/<id>/dismiss      {t}
 *   POST /coach/admin/onboard/<id>/lead-address {t, address}   renames the lead address before it is connected
 *   POST /coach/admin/onboard/<id>/welcome      {t, subject, text}   saves the welcome email draft
 *   POST /coach/admin/onboard/<id>/welcome-send {t, subject, text}   sends it to the person who enrolled
 *   POST /coach/admin/onboard/<id>/connect      {t, location_token, webhook}   calendar, reminders, staff tags, lead routing
 *   GET  /coach/logo/<id>?t=                    the dealer logo, public so the Deal Desk build can use it
 *   GET  /coach/admin/onboard                   every signup and the last form check   (x-admin-key)
 *   POST /coach/admin/onboard/check             check the signup forms now             (x-admin-key)
 * The t token in each review link is the signup's own secret; the logo has a separate one. The list and manual check
 * need the admin key.
 */
import REVIEW_PAGE from '../../../pages/onboard-review.html';
import { sameText } from '../admin';
import type { Env } from '../types';
import { WEBHOOK } from '../adf/http';
import { isFeature } from './access';
import type { NewUser } from './agency';
import { logoBytes, parseDealDesk } from './dealdesk';
import { DESK_NAME, type ApproveInput, type DeskResult, type OnboardDesk } from './desk';
import { isLeadAddress, LEAD_DOMAIN } from './enroll';

const SIGNUP_ID = /^[A-Za-z0-9-]{10,60}$/;
/** Room for a logo of up to about 1 MB as a data URI. */
const MAX_BODY_BYTES = 1_500_000;
const MAX_USERS = 40;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_WELCOME_CHARS = 8000;

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const fromResult = <T extends object>(result: DeskResult<T>): Response => (result.ok ? json(200, result.value) : json(result.status, { error: result.error }));

export const desk = (env: Env): DurableObjectStub<OnboardDesk> => env.ONBOARD_DESK.get(env.ONBOARD_DESK.idFromName(DESK_NAME));

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max = 200): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
	const body = await request.text();
	if (body.length > MAX_BODY_BYTES) return null;
	try {
		const parsed: unknown = JSON.parse(body || '{}');
		return isRecord(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

type Parsed = { ok: true; input: ApproveInput } | { ok: false; error: string };

export function parseApprove(body: Record<string, unknown>): Parsed {
	const loc = isRecord(body.location) ? body.location : {};
	const location: ApproveInput['location'] = {
		name: text(loc.name, 100),
		phone: text(loc.phone, 30),
		email: text(loc.email, 120).toLowerCase(),
		website: text(loc.website, 200),
		address: text(loc.address, 200),
		city: text(loc.city, 80),
		state: text(loc.state, 40),
		postal_code: text(loc.postal_code, 20),
		country: text(loc.country, 2).toUpperCase() || 'US',
		timezone: text(loc.timezone, 60)
	};
	if (location.name.length < 2) return { ok: false, error: 'The sub-account needs a name.' };
	const rawUsers = Array.isArray(body.users) ? body.users.filter(isRecord).slice(0, MAX_USERS) : [];
	const users: NewUser[] = [];
	for (const u of rawUsers) {
		const user: NewUser = {
			first: text(u.first, 60),
			last: text(u.last, 60),
			email: text(u.email, 120).toLowerCase(),
			phone: text(u.phone, 30),
			role: u.role === 'admin' ? 'admin' : 'user',
			receives_leads: u.receives_leads === true
		};
		if (!user.first || !EMAIL.test(user.email)) return { ok: false, error: `Each login needs a first name and a valid email (check ${user.email || user.first || 'a blank row'}).` };
		if (users.some(x => x.email === user.email)) return { ok: false, error: `${user.email} is on the list twice.` };
		users.push(user);
	}
	let dealDesk: ApproveInput['deal_desk'];
	if (isRecord(body.deal_desk)) {
		const desk = parseDealDesk(body.deal_desk);
		if (!desk.ok) return { ok: false, error: desk.error };
		dealDesk = desk.input;
	}
	const features = Array.isArray(body.features) ? [...new Set(body.features.map(f => text(f, 40)).filter(isFeature))] : undefined;
	return {
		ok: true,
		input: {
			location,
			snapshot_id: text(body.snapshot_id, 60),
			users,
			allow_duplicate: body.allow_duplicate === true,
			...(dealDesk ? { deal_desk: dealDesk } : {}),
			...(features ? { features } : {})
		}
	};
}

const isAdmin = (request: Request, env: Env): boolean => {
	const key = request.headers.get('x-admin-key') ?? '';
	return Boolean(env.ADMIN_KEY && key && sameText(key, env.ADMIN_KEY));
};

/** GET /coach/logo/<id>?t= serves the logo Mat uploaded for the dealer's Deal Desk. */
export async function logoResponse(env: Env, id: string, url: URL): Promise<Response> {
	if (!SIGNUP_ID.test(id)) return json(404, { error: 'not found' });
	const logo = await desk(env).logo(id, url.searchParams.get('t') ?? '');
	if (!logo) return json(404, { error: 'not found' });
	return new Response(logoBytes(logo), {
		headers: { 'content-type': logo.type, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }
	});
}

export const reviewPage = (): Response =>
	new Response(REVIEW_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });

/** The /coach/admin/onboard API. `parts` starts after "onboard". */
export async function handleOnboardApi(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (parts.length === 0 || parts[0] === 'check') {
		if (!isAdmin(request, env)) return json(401, { error: 'admin key required' });
		if (parts.length === 0 && request.method === 'GET') return json(200, { last_check: await desk(env).lastPoll(), signups: await desk(env).list() });
		if (parts.length === 1 && request.method === 'POST') return json(200, await desk(env).poll());
		return json(405, { error: 'method not allowed' });
	}
	const id = parts[0] ?? '';
	if (!SIGNUP_ID.test(id)) return json(404, { error: 'signup not found' });
	if (parts.length === 1 && request.method === 'GET') return fromResult(await desk(env).review(id, url.searchParams.get('t') ?? ''));
	if (parts.length !== 2 || request.method !== 'POST') return json(405, { error: 'method not allowed' });
	const body = await readBody(request);
	if (!body) return json(400, { error: 'send JSON' });
	const token = text(body.t, 100);
	if (parts[1] === 'dismiss') return fromResult(await desk(env).dismiss(id, token));
	if (parts[1] === 'deal-desk') {
		const dealDesk = parseDealDesk(body.deal_desk);
		if (!dealDesk.ok) return json(400, { error: dealDesk.error });
		return fromResult(await desk(env).orderDealDesk(id, token, dealDesk.input));
	}
	if (parts[1] === 'lead-address') {
		const address = text(body.address, 120).toLowerCase();
		if (!isLeadAddress(address)) return json(400, { error: `The lead address must look like name@${LEAD_DOMAIN}.` });
		return fromResult(await desk(env).setLeadAddress(id, token, address));
	}
	if (parts[1] === 'welcome' || parts[1] === 'welcome-send') {
		const subject = text(body.subject, 200);
		const message = typeof body.text === 'string' ? body.text.replace(/\r\n/g, '\n').trim().slice(0, MAX_WELCOME_CHARS) : '';
		if (!subject || !message) return json(400, { error: 'The welcome email needs a subject and a message.' });
		return fromResult(parts[1] === 'welcome' ? await desk(env).saveWelcome(id, token, subject, message) : await desk(env).sendWelcome(id, token, subject, message));
	}
	if (parts[1] === 'connect') {
		const webhook = text(body.webhook, 300);
		if (webhook && !WEBHOOK.test(webhook)) return json(400, { error: 'The webhook must be a HighLevel inbound webhook URL (https://services.leadconnectorhq.com/hooks/…/webhook-trigger/…).' });
		return fromResult(await desk(env).connectLocation(id, token, { location_token: text(body.location_token, 200), webhook }));
	}
	if (parts[1] !== 'approve') return json(404, { error: 'not found' });
	const parsed = parseApprove(body);
	if (!parsed.ok) return json(400, { error: parsed.error });
	return fromResult(await desk(env).approve(id, token, parsed.input));
}
