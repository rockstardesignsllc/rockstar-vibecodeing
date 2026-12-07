/**
 * The dealer enrollment site, served at dealeronboarding.rockstarcrm.app (and under /enroll on the Worker's own
 * address, for testing):
 *   GET  /                    the dealer enrollment page (pages/enroll.html)
 *   GET  /staff/<id>?k=       the same page, showing the staff step for that dealership
 *   POST /api/dealer          the dealer enrollment; answers {id, staff_key, lead_address}
 *   GET  /api/staff/<id>?k=   the dealership name and who is already on the staff list
 *   POST /api/staff/<id>      {k, staff: [...]} adds or updates staff members
 * The staff link's k is the signup's staff secret. Nothing here creates anything in HighLevel except the contacts in
 * Rockstar Designs; Mat still approves each dealer.
 */
import ENROLL_PAGE from '../../../pages/enroll.html';
import type { Env } from '../types';
import { readDealerEnrollment, readStaff } from './enroll';
import { desk } from './routes';

export const ENROLL_HOST = 'dealeronboarding.rockstarcrm.app';
export const ENROLL_TEST_PREFIX = 'enroll';

const SIGNUP_ID = /^web-[0-9a-f]{24}$/;
const MAX_BODY_BYTES = 1_600_000;

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const page = (): Response =>
	new Response(ENROLL_PAGE, {
		headers: {
			'content-type': 'text/html; charset=utf-8',
			'cache-control': 'no-store',
			'referrer-policy': 'no-referrer',
			'x-frame-options': 'DENY',
			'x-content-type-options': 'nosniff'
		}
	});

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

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

const sameOrigin = (request: Request, url: URL): boolean => {
	const origin = request.headers.get('origin');
	return !origin || origin === url.origin;
};

/** Handles a request to the enrollment site. `parts` are the path segments after the host (or after /enroll). */
export async function handleEnroll(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (request.method === 'GET' && (parts.length === 0 || (parts.length === 2 && parts[0] === 'staff'))) return page();
	if (parts[0] !== 'api') return json(404, { error: 'not found' });
	if (request.method === 'POST' && !sameOrigin(request, url)) return json(403, { error: 'origin not allowed' });
	const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';

	if (parts.length === 2 && parts[1] === 'dealer' && request.method === 'POST') {
		if (!(await env.START_LIMITER.limit({ key: `enroll:${ip}` })).success) return json(429, { error: 'Too many tries. Please wait a minute and try again.' });
		const body = await readBody(request);
		if (!body) return json(400, { error: 'That did not come through. Please try again, or use a smaller logo.' });
		if (typeof body.company_fax === 'string' && body.company_fax) return json(200, { id: '', staff_key: '', lead_address: '' });
		const read = readDealerEnrollment(body);
		if (!read.ok) return json(400, { error: read.error });
		return json(200, await desk(env).enroll(read.value));
	}

	if (parts.length === 3 && parts[1] === 'staff') {
		const id = parts[2] ?? '';
		if (!SIGNUP_ID.test(id)) return json(404, { error: 'This staff link was not found.' });
		if (request.method === 'GET') {
			const result = await desk(env).staffPage(id, url.searchParams.get('k') ?? '');
			return result.ok ? json(200, result.value) : json(result.status, { error: result.error });
		}
		if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
		if (!(await env.MESSAGE_LIMITER.limit({ key: `enroll-staff:${ip}` })).success) return json(429, { error: 'Too many tries. Please wait a minute and try again.' });
		const body = await readBody(request);
		if (!body) return json(400, { error: 'That did not come through. Please try again.' });
		const read = readStaff(body, new Date().toISOString());
		if (!read.ok) return json(400, { error: read.error });
		const result = await desk(env).addStaff(id, typeof body.k === 'string' ? body.k : '', read.value);
		return result.ok ? json(200, result.value) : json(result.status, { error: result.error });
	}
	return json(404, { error: 'not found' });
}
