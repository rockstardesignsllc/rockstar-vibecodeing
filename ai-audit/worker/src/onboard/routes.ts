/**
 * New client onboarding routes. Both live under paths Cloudflare Access already guards on the Call Coach address.
 *   GET  /coach/setup/onboard/<id>?t=           the review page (pages/onboard-review.html)
 *   GET  /coach/admin/onboard/<id>?t=           the signup, its staff, snapshots and duplicate check
 *   POST /coach/admin/onboard/<id>/approve      {t, location, snapshot_id, users, allow_duplicate}
 *   POST /coach/admin/onboard/<id>/dismiss      {t}
 *   GET  /coach/admin/onboard                   every signup and the last form check   (x-admin-key)
 *   POST /coach/admin/onboard/check             check the signup forms now             (x-admin-key)
 * The t token in each review link is the signup's own secret; the list and manual check need the admin key.
 */
import REVIEW_PAGE from '../../../pages/onboard-review.html';
import { sameText } from '../admin';
import type { Env } from '../types';
import type { NewUser } from './agency';
import { DESK_NAME, type ApproveInput, type DeskResult, type OnboardDesk } from './desk';

const SIGNUP_ID = /^[A-Za-z0-9-]{10,60}$/;
const MAX_BODY_BYTES = 50_000;
const MAX_USERS = 40;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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
			role: u.role === 'admin' ? 'admin' : 'user'
		};
		if (!user.first || !EMAIL.test(user.email)) return { ok: false, error: `Each login needs a first name and a valid email (check ${user.email || user.first || 'a blank row'}).` };
		if (users.some(x => x.email === user.email)) return { ok: false, error: `${user.email} is on the list twice.` };
		users.push(user);
	}
	return { ok: true, input: { location, snapshot_id: text(body.snapshot_id, 60), users, allow_duplicate: body.allow_duplicate === true } };
}

const isAdmin = (request: Request, env: Env): boolean => {
	const key = request.headers.get('x-admin-key') ?? '';
	return Boolean(env.ADMIN_KEY && key && sameText(key, env.ADMIN_KEY));
};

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
	if (parts[1] !== 'approve') return json(404, { error: 'not found' });
	const parsed = parseApprove(body);
	if (!parsed.ok) return json(400, { error: parsed.error });
	return fromResult(await desk(env).approve(id, token, parsed.input));
}
