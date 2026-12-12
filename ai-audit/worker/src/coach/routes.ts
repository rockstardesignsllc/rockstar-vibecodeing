/**
 * Call Coach routes.
 *   GET  /coach/setup                          the setup page (pages/call-coach-setup.html)
 *   GET  /coach/admin/dealers/<location>       settings and counts              (x-admin-key)
 *   PUT  /coach/admin/dealers/<location>       create or update a dealership    (x-admin-key)
 *   POST /coach/admin/dealers/<location>/run   score now; {"message_id","deliver"} scores one call (x-admin-key)
 *   POST /coach/admin/pdf                      PDF framework in, plain text out (x-admin-key)
 *   GET  /coach/d/<location>?key=&date=        the manager dashboard for one day
 *   GET  /coach/d/<location>/call/<id>?key=    one call's full summary
 *   GET  /coach/d/<location>/rec/<id>?key=     that call's recording (a practice call's comes from the practice line's sub-account)
 *   GET  /coach/d/<location>/help?key=         help and phone connections (RingCentral, GoTo Connect, CallRevu/Calldrip)
 *   POST /coach/d/<location>/disconnect?key=   disconnects the dealership's phone system
 *   GET  /coach/connect/<source>/start?loc=&key=   sends the dealership's phone admin to sign in (ringcentral, goto)
 *   GET  /coach/connect/<source>/callback      where the phone system sends them back
 *   POST /coach/hook/calldrip/<location>/<hook key>   Calldrip's "After the Call" webhook
 *   /coach/setup/onboard, /coach/admin/onboard and /coach/logo  new client onboarding, see onboard/routes.ts
 *   POST /coach/practice/lookup                Rex looks up a practice code mid-call   (Authorization: Bearer COACH_PRACTICE_KEY)
 * Each dealership lives in its own DealerCoach Durable Object, named by its HighLevel location id.
 */
import { anthropicClient } from '../anthropic';
import SETUP_PAGE from '../../../pages/call-coach-setup.html';
import { sameText } from '../admin';
import type { Env } from '../types';
import type { CoachResult, DealerCoach, DealerStatus } from './dealer';
import { DIRECTORY_NAME } from './directory';
import { recording } from './ghl';
import { callPage, dashboardPage, dashboardUrl, helpPage, helpUrl, leadWidgetUrl, staffPage } from './render';
import * as phones from './phones';
import { PHONE_LABELS, isOAuthSource, type OAuthSource } from './phones/types';
import { PRACTICE_CODE_DAYS, practiceLines } from './practice';
import { pdfToText } from './score';
import { handleOnboardApi, logoResponse, reviewPage } from '../onboard/routes';
import { DEPARTMENTS, isInboundDepartment, isStaffDepartment, type DealerConfigInput, type Department, type InboundDepartment, type StaffMember } from './types';

const LOCATION_ID = /^[A-Za-z0-9]{10,40}$/;
const MESSAGE_ID = /^[A-Za-z0-9]{10,40}$/;
const MAX_CONFIG_BYTES = 400_000;
const MAX_PDF_BYTES = 8_000_000;
const MAX_HOOK_BYTES = 200_000;
const HOOK_KEY = /^[a-f0-9]{32}$/;
const NONCE = /^[a-f0-9]{32}$/;

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const RANGE = /^bytes=(\d*)-(\d*)$/;

/**
 * Serves a file with byte-range support. Safari and iOS only play audio from a server that answers range requests,
 * and HighLevel's recording route does not, so the whole recording is read and the asked-for slice returned.
 */
function ranged(file: ArrayBuffer, type: string, range: string | null): Response {
	const size = file.byteLength;
	const headers = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=3600', 'content-disposition': 'inline' };
	const match = range ? RANGE.exec(range.trim()) : null;
	if (!match || (!match[1] && !match[2])) return new Response(file, { headers: { ...headers, 'content-length': String(size) } });
	const suffix = !match[1];
	const start = suffix ? Math.max(0, size - Number(match[2])) : Number(match[1]);
	const end = suffix || !match[2] ? size - 1 : Math.min(Number(match[2]), size - 1);
	if (start > end || start >= size) return new Response(null, { status: 416, headers: { ...headers, 'content-range': `bytes */${size}` } });
	return new Response(file.slice(start, end + 1), {
		status: 206,
		headers: { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) }
	});
}

const html = (status: number, body: string): Response =>
	new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });

const notFound = (): Response => html(404, '<p>Not found.</p>');

const fromResult = <T extends object>(result: CoachResult<T>): Response => (result.ok ? json(200, result.value) : json(result.status, { error: result.error }));

const dealer = (env: Env, locationId: string): DurableObjectStub<DealerCoach> => env.DEALER_COACH.get(env.DEALER_COACH.idFromName(locationId));

const isAdmin = (request: Request, env: Env): boolean => {
	const key = request.headers.get('x-admin-key') ?? '';
	return Boolean(env.ADMIN_KEY && key && sameText(key, env.ADMIN_KEY));
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
	const body = await request.text();
	if (body.length > MAX_CONFIG_BYTES) return null;
	if (!body) return {};
	try {
		const parsed: unknown = JSON.parse(body);
		return isRecord(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
const flag = (value: unknown): boolean | undefined => (typeof value === 'boolean' ? value : undefined);
const departments = (value: unknown): Record<string, InboundDepartment> | undefined =>
	isRecord(value) ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, InboundDepartment] => isInboundDepartment(entry[1]))) : undefined;

/** The staff list from a request body: entries with a name and a department. */
const staffMembers = (value: unknown): StaffMember[] | undefined =>
	Array.isArray(value)
		? value.filter(isRecord).flatMap(member => {
				const name = text(member.name)?.trim();
				return name && isStaffDepartment(member.department) ? [{ name, department: member.department, phone: text(member.phone) ?? '', email: text(member.email) ?? '' }] : [];
			})
		: undefined;

/** Keeps only well-formed settings from a request body. Anything missing or malformed is left as it was. */
function settings(body: Record<string, unknown>): DealerConfigInput {
	const scripts = isRecord(body.scripts)
		? Object.fromEntries(DEPARTMENTS.map(d => [d, text((body.scripts as Record<string, unknown>)[d])?.trim()]).filter((entry): entry is [Department, string] => typeof entry[1] === 'string'))
		: undefined;
	const input: DealerConfigInput = {};
	const set = <K extends keyof DealerConfigInput>(key: K, value: DealerConfigInput[K] | undefined): void => {
		if (value !== undefined) input[key] = value;
	};
	set('token', text(body.token));
	set('name', text(body.name));
	set('timezone', text(body.timezone));
	set('enabled', flag(body.enabled));
	set('send_emails', flag(body.send_emails));
	set('score_outbound', flag(body.score_outbound));
	set('managers', Array.isArray(body.managers) ? body.managers.filter((m): m is string => typeof m === 'string') : undefined);
	set('staff', staffMembers(body.staff));
	set('scripts', scripts);
	set('numbers', departments(body.numbers));
	set('users', departments(body.users));
	set('default_department', isInboundDepartment(body.default_department) ? body.default_department : undefined);
	set('min_seconds', typeof body.min_seconds === 'number' && Number.isFinite(body.min_seconds) ? body.min_seconds : undefined);
	set('scoring_started_at', text(body.scoring_started_at) && !Number.isNaN(Date.parse(text(body.scoring_started_at) ?? '')) ? text(body.scoring_started_at) : undefined);
	return input;
}

const toBase64 = (bytes: Uint8Array): string => {
	let binary = '';
	for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return btoa(binary);
};

interface DealerRow {
	location_id: string;
	name: string;
	enabled: boolean;
	score_outbound: boolean;
	scored: number;
	last_check: DealerStatus['last_check'];
	dashboard: string;
	lead_widget: string;
}

/** Every dealership set up for Call Coach, by name, with its dashboard link. */
async function dealerList(env: Env): Promise<DealerRow[]> {
	const ids = await env.COACH_DIRECTORY.get(env.COACH_DIRECTORY.idFromName(DIRECTORY_NAME)).list();
	const statuses = await Promise.all(ids.map(id => dealer(env, id).status()));
	return statuses
		.flatMap(status => (status.ok ? [status.value] : []))
		.map(({ config, scored, last_check }) => ({
			location_id: config.location_id,
			name: config.name,
			enabled: config.enabled,
			score_outbound: config.score_outbound === true,
			scored,
			last_check,
			dashboard: dashboardUrl(env.COACH_BASE_URL, config),
			lead_widget: leadWidgetUrl(env.COACH_BASE_URL, config)
		}))
		.sort((x, y) => x.name.localeCompare(y.name));
}

async function handleAdmin(request: Request, env: Env, parts: string[]): Promise<Response> {
	if (!isAdmin(request, env)) return json(401, { error: 'admin key required' });
	if (parts.length === 1 && parts[0] === 'pdf' && request.method === 'POST') {
		const bytes = new Uint8Array(await request.arrayBuffer());
		if (bytes.length === 0 || bytes.length > MAX_PDF_BYTES) return json(400, { error: 'Send one PDF up to 8 MB.' });
		const client = anthropicClient(env);
		try {
			return json(200, { text: await pdfToText(client, env.MODEL, toBase64(bytes)) });
		} catch (error) {
			return json(502, { error: error instanceof Error ? error.message : 'could not read the PDF' });
		}
	}
	if (parts.length === 1 && parts[0] === 'dealers' && request.method === 'GET') return json(200, { dealers: await dealerList(env) });
	const locationId = parts[1] ?? '';
	if (parts[0] !== 'dealers' || !LOCATION_ID.test(locationId)) return json(404, { error: 'not found' });
	const stub = dealer(env, locationId);
	if (parts.length === 2 && request.method === 'GET') return fromResult(await stub.status());
	if (parts.length === 2 && request.method === 'DELETE') return fromResult(await stub.remove(locationId));
	if (parts.length === 2 && request.method === 'PUT') {
		const body = await readJson(request);
		if (!body) return json(400, { error: 'send the settings as JSON' });
		return fromResult(await stub.configure(locationId, settings(body)));
	}
	if (parts.length === 3 && parts[2] === 'run' && request.method === 'POST') {
		const body = await readJson(request);
		if (!body) return json(400, { error: 'send JSON' });
		const messageId = typeof body.message_id === 'string' && MESSAGE_ID.test(body.message_id) ? body.message_id : undefined;
		return fromResult(await stub.run({ ...(messageId ? { message_id: messageId } : {}), deliver: body.deliver !== false }));
	}
	return json(405, { error: 'method not allowed' });
}

const offered = (env: Env): Record<OAuthSource, boolean> => ({ ringcentral: phones.configured(env, 'ringcentral'), goto: phones.configured(env, 'goto') });

async function handleHelp(env: Env, stub: DurableObjectStub<DealerCoach>, key: string, url: URL): Promise<Response> {
	const info = await stub.helpInfo(key);
	if (!info.ok) return notFound();
	const connected = url.searchParams.get('connected');
	const problem = url.searchParams.get('error');
	const notice = isOAuthSource(connected)
		? { ok: true, text: `${PHONE_LABELS[connected]} is connected. Recorded calls from now on will be scored.` }
		: problem
			? { ok: false, text: problem.slice(0, 300) }
			: url.searchParams.get('disconnected')
				? { ok: true, text: 'Your phone system is disconnected. Its calls are no longer scored.' }
				: null;
	return html(200, helpPage(env.COACH_BASE_URL, info.value.dealer, { phone: info.value.phone, hook_key: info.value.hook_key, offered: offered(env), notice }));
}

async function handleDealerView(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	const locationId = parts[0] ?? '';
	const key = url.searchParams.get('key') ?? '';
	if (!LOCATION_ID.test(locationId) || !key) return notFound();
	const stub = dealer(env, locationId);
	const base = env.COACH_BASE_URL;
	if (parts.length === 2 && parts[1] === 'disconnect' && request.method === 'POST') {
		const done = await stub.disconnect(key);
		return done.ok ? Response.redirect(helpUrl(base, done.value, '&disconnected=1'), 303) : notFound();
	}
	if (request.method !== 'GET') return notFound();
	if (parts.length === 2 && parts[1] === 'help') return handleHelp(env, stub, key, url);
	const access = await stub.access(key);
	if (!access) return notFound();
	if (parts.length === 1) {
		const date = url.searchParams.get('date');
		if (!date) {
			const recent = await stub.recent(key);
			return recent.ok ? html(200, staffPage(recent.value.days, recent.value.today, recent.value.records, base, access, recent.value.staff)) : notFound();
		}
		const day = await stub.day(key, date);
		return day.ok ? html(200, dashboardPage(day.value.date, day.value.today, day.value.records, base, access, day.value.staff)) : notFound();
	}
	const id = parts[2] ?? '';
	if (parts.length !== 3 || !MESSAGE_ID.test(id)) return notFound();
	const call = await stub.call(key, id);
	if (!call.ok) return notFound();
	if (parts[1] === 'call') return html(200, callPage(call.value, base, access, env.COACH_APP_URL, practiceLines(env.COACH_PRACTICE_LINES)[0] ?? ''));
	if (parts[1] === 'rec' && call.value.source && call.value.source !== 'highlevel') {
		const audio = await stub.externalAudio(key, id);
		if (!audio.ok) return json(audio.status, { error: audio.error });
		return ranged(audio.value.bytes, audio.value.type, request.headers.get('range'));
	}
	if (parts[1] === 'rec') {
		const host = call.value.practice?.host;
		const holder = host ? await dealer(env, host).practiceAccess(id, locationId) : access;
		if (!holder) return notFound();
		const audio = await recording(holder, id);
		if (!audio.ok) return json(502, { error: `HighLevel did not return the recording (${audio.status}).` });
		return ranged(await audio.arrayBuffer(), audio.headers.get('content-type') ?? 'audio/x-wav', request.headers.get('range'));
	}
	return notFound();
}

const SPOKEN_DIGITS: Record<string, string> = { zero: '0', oh: '0', o: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' };

/** Digits in a value, with spelled-out digits ("four eight two") turned into numbers. */
const digitsOf = (text: string): string =>
	text
		.toLowerCase()
		.replace(/[a-z]+/g, word => SPOKEN_DIGITS[word] ?? ' ')
		.replace(/\D/g, '');

/** The practice code in a lookup body, wherever HighLevel puts it: six digits, spoken spacing removed. */
function codeIn(value: unknown, depth = 0): string {
	if (typeof value === 'string' || typeof value === 'number') {
		const digits = digitsOf(String(value));
		return digits.length === 6 ? digits : '';
	}
	if (depth > 4 || typeof value !== 'object' || value === null) return '';
	const record = value as Record<string, unknown>;
	if ('code' in record) {
		const direct = codeIn(record.code, depth + 1);
		if (direct) return direct;
	}
	for (const inner of Object.values(record)) {
		const found = codeIn(inner, depth + 1);
		if (found) return found;
	}
	return '';
}

const notUsable = (reason: 'not_found' | 'expired' | 'unclear', message: string): Response => json(200, { found: false, reason, message });

/**
 * Rex's mid-call lookup. Answers 200 with found false for a bad code, so the agent reads the message instead of
 * treating it as a failed request.
 */
async function handlePracticeLookup(request: Request, env: Env): Promise<Response> {
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
	if (!env.COACH_PRACTICE_KEY) return json(503, { error: 'practice lookups are not set up' });
	const auth = request.headers.get('authorization') ?? '';
	if (!sameText(auth.replace(/^Bearer\s+/i, ''), env.COACH_PRACTICE_KEY)) return json(401, { error: 'not authorized' });
	if (!(await env.MESSAGE_LIMITER.limit({ key: 'practice-lookup' })).success) return json(429, { error: 'too many lookups, try again in a minute' });
	const raw = (await request.text()).slice(0, 10_000);
	let body: unknown = raw;
	try {
		body = JSON.parse(raw);
	} catch {
		// HighLevel may send the parameters form-encoded; the digits are read from the raw text.
	}
	const code = codeIn(body);
	if (!code) return notUsable('unclear', 'Rex did not get six digits. Ask the caller to read the six-digit code again, one digit at a time.');
	const entry = await env.COACH_DIRECTORY.get(env.COACH_DIRECTORY.idFromName(DIRECTORY_NAME)).findCode(code);
	if (!entry) return notUsable('not_found', 'No call has that code. Read the digits back to check them; if they were right, offer general practice instead.');
	if (Date.now() > entry.expires) return notUsable('expired', `That code has expired. Codes work for ${PRACTICE_CODE_DAYS} days after the call is scored. Offer general practice instead.`);
	const brief = await dealer(env, entry.location_id).practiceBrief(entry.call_id, code);
	return brief ? json(200, brief) : notUsable('not_found', 'That call is no longer available. Offer general practice instead.');
}

/** Sends the dealership's phone admin to the phone system's sign-in, carrying a one-time value back to us. */
async function handleConnect(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	const source = parts[0];
	if (request.method !== 'GET' || !isOAuthSource(source) || !phones.configured(env, source)) return notFound();
	if (parts[1] === 'start') {
		const locationId = url.searchParams.get('loc') ?? '';
		const key = url.searchParams.get('key') ?? '';
		if (!LOCATION_ID.test(locationId) || !key) return notFound();
		const started = await dealer(env, locationId).startConnect(key, source);
		return started.ok ? Response.redirect(phones.authorizeUrl(env, source, `${locationId}.${started.value.nonce}`), 302) : notFound();
	}
	if (parts[1] === 'callback') {
		const [locationId = '', nonce = ''] = (url.searchParams.get('state') ?? '').split('.');
		if (!LOCATION_ID.test(locationId) || !NONCE.test(nonce)) return notFound();
		const stub = dealer(env, locationId);
		const code = url.searchParams.get('code') ?? '';
		const denied = url.searchParams.get('error_description') || url.searchParams.get('error');
		const finished = code ? await stub.finishConnect(source, nonce, code) : null;
		if (finished?.ok) return Response.redirect(helpUrl(env.COACH_BASE_URL, finished.value, `&connected=${source}`), 302);
		const reason = finished && !finished.ok ? finished.error : `${PHONE_LABELS[source]} sign-in was not finished${denied ? `: ${denied}` : ''}. Click Connect to try again.`;
		return html(400, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Phone connection</title><body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:560px;margin:40px auto;padding:0 16px;line-height:1.5"><h1 style="font-size:20px">The phone connection did not finish</h1><p>${reason.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</p><p>Go back to your Call Coach dashboard, open Help and phone connections, and click Connect again.</p></body>`);
	}
	return notFound();
}

/** Calldrip's webhook. Any event other than a finished call with a recording is acknowledged and ignored. */
async function handleCalldripHook(request: Request, env: Env, parts: string[]): Promise<Response> {
	const [locationId = '', hookKey = ''] = parts;
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
	if (!LOCATION_ID.test(locationId) || !HOOK_KEY.test(hookKey)) return json(404, { error: 'not found' });
	const raw = await request.text();
	if (raw.length > MAX_HOOK_BYTES) return json(413, { error: 'too large' });
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return json(400, { error: 'Set the webhook Data Format to JSON.' });
	}
	const call = phones.calldripCall(body);
	if (!call) return json(200, { ok: true, queued: false });
	return fromResult(await dealer(env, locationId).calldripHook(hookKey, call));
}

export async function handleCoach(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (parts[0] === 'setup' || parts[0] === 'admin') {
		// Setup and admin answer only on the Call Coach address, where Cloudflare Access guards them.
		if (url.host !== new URL(env.COACH_BASE_URL).host) {
			return parts[0] === 'setup' ? Response.redirect(`${env.COACH_BASE_URL}/coach/setup`, 302) : json(403, { error: `use ${env.COACH_BASE_URL}` });
		}
		if (parts.length === 1 && parts[0] === 'setup' && request.method === 'GET') return html(200, SETUP_PAGE);
		if (parts.length === 3 && parts[0] === 'setup' && parts[1] === 'onboard' && request.method === 'GET') return reviewPage();
		if (parts[0] === 'admin' && parts[1] === 'onboard') return handleOnboardApi(request, env, parts.slice(2), url);
		if (parts[0] === 'admin') return handleAdmin(request, env, parts.slice(1));
	}
	if (parts.length === 2 && parts[0] === 'logo' && request.method === 'GET') return logoResponse(env, parts[1] ?? '', url);
	if (parts[0] === 'd') return handleDealerView(request, env, parts.slice(1), url);
	if (parts.length === 2 && parts[0] === 'practice' && parts[1] === 'lookup') return handlePracticeLookup(request, env);
	if (parts.length === 3 && parts[0] === 'connect') return handleConnect(request, env, parts.slice(1), url);
	if (parts.length === 4 && parts[0] === 'hook' && parts[1] === 'calldrip') return handleCalldripHook(request, env, parts.slice(2));
	return json(404, { error: 'not found' });
}
