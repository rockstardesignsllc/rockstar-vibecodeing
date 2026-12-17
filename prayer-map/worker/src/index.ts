import { adminPage } from './admin';
import { centralDate, centralHour, previousMonth } from './central';
import { heldEmail, reminderEmail, wrapUpEmail } from './emails';
import { highLevelReady, sendEmail, syncContact } from './highlevel';
import { placeLists, resolveZip } from './places';
import { emailDomainTakesMail } from './contact';
import { prayerToken, verifiedPinIds } from './prayed';
import { ACTIVE_PER_PERSON, PrayerMap, toPublic } from './store';
import { ADMIN_ACTIONS, type AdminAction, type Env, type PinRecord } from './types';
import { InvalidSignup, parseSignup } from './validate';

export { PrayerMap };

const CORS = {
	'access-control-allow-origin': '*',
	'access-control-allow-methods': 'GET, POST, OPTIONS',
	'access-control-allow-headers': 'content-type, x-admin-key',
	'access-control-max-age': '86400'
};

const json = (data: unknown, status = 200, cache = 'no-store'): Response =>
	new Response(JSON.stringify(data), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

const store = (env: Env): DurableObjectStub<PrayerMap> => env.PRAYER_MAP.get(env.PRAYER_MAP.idFromName('main'));

/** The hour (Central) the daily reminder emails go out. */
const REMINDER_HOUR = 8;

function isAdmin(request: Request, env: Env): boolean {
	const key = request.headers.get('x-admin-key') ?? new URL(request.url).searchParams.get('key') ?? '';
	return Boolean(env.ADMIN_KEY) && key === env.ADMIN_KEY;
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
	try {
		const body: unknown = await request.json();
		return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
	} catch {
		return null;
	}
}

async function afterSignup(env: Env, pin: PinRecord): Promise<void> {
	if (!highLevelReady(env)) return;
	try {
		const contactId = await syncContact(env, pin);
		await store(env).setContact(pin.id, contactId);
	} catch (error) {
		console.error('Prayer Map contact sync failed', pin.id, error);
	}
	if (pin.status !== 'held') return;
	const message = heldEmail(env, pin);
	for (const moderator of (env.MODERATOR_CONTACT_IDS ?? '').split(',').map((id) => id.trim()).filter(Boolean)) {
		try {
			await sendEmail(env, moderator, message.subject, message.html);
		} catch (error) {
			console.error('Prayer Map held notice failed', moderator, error);
		}
	}
}

async function submit(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
	const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
	const { success } = await env.SUBMIT_LIMITER.limit({ key: ip });
	if (!success) return json({ error: "That's a lot of prayer pins at once. Please wait a minute and try again." }, 429);
	const body = await readJson(request);
	if (!body) return json({ error: 'Something went wrong. Please try again.' }, 400);
	if (typeof body.website === 'string' && body.website !== '') return json({ ok: true, held: true });
	try {
		const signup = parseSignup(body);
		if (!(await emailDomainTakesMail(signup.email))) {
			return json({ error: "That email address can't get mail. Please check it.", field: 'email' }, 400);
		}
		if ((await store(env).activeFor(signup.email, signup.phone)) >= ACTIVE_PER_PERSON) {
			return json({ error: `You're already praying over ${ACTIVE_PER_PERSON} places. Thank you! You can add more when one finishes.` }, 429);
		}
		const pin = await store(env).add(signup);
		ctx.waitUntil(afterSignup(env, pin));
		return json({ ok: true, held: pin.status === 'held', pin: pin.status === 'live' && pin.showsAt <= Date.now() ? toPublic(pin) : null });
	} catch (error) {
		if (error instanceof InvalidSignup) return json({ error: error.message, field: error.field }, 400);
		throw error;
	}
}

/** The "I prayed today" button: the page posts the signed token from the reminder email. */
async function prayed(request: Request, env: Env): Promise<Response> {
	const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
	const { success } = await env.SUBMIT_LIMITER.limit({ key: `prayed:${ip}` });
	if (!success) return json({ error: 'Please wait a minute and try again.' }, 429);
	const body = await readJson(request);
	const token = typeof body?.token === 'string' ? body.token : '';
	const ids = await verifiedPinIds(env, token);
	if (ids.length === 0) return json({ error: "We couldn't match that prayer link." }, 400);
	const results = await store(env).recordPrayer(ids, centralDate(Date.now()));
	if (results.length === 0) return json({ error: 'That prayer commitment has finished. Thank you for praying!', finished: true }, 410);
	return json({ ok: true, results });
}

async function moderate(request: Request, env: Env, id: string, action: string): Promise<Response> {
	if (!isAdmin(request, env)) return json({ error: 'Not allowed' }, 403);
	if (!(ADMIN_ACTIONS as readonly string[]).includes(action)) return json({ error: 'Unknown action' }, 400);
	const changed = await store(env).moderate(id, action as AdminAction);
	return json({ ok: changed }, changed ? 200 : 404);
}

function byContact<T>(items: T[], contactOf: (item: T) => string): Map<string, T[]> {
	const groups = new Map<string, T[]>();
	for (const item of items) groups.set(contactOf(item), [...(groups.get(contactOf(item)) ?? []), item]);
	return groups;
}

/** 8 AM Central: today's reminders, then a wrap up for every commitment that finished since yesterday. */
async function sendDailyEmails(env: Env): Promise<void> {
	const now = Date.now();
	if (centralHour(now) !== REMINDER_HOUR || !highLevelReady(env)) return;
	const today = centralDate(now);
	const due = await store(env).dueReminders(today);
	for (const [contactId, pins] of byContact(due, (pin) => pin.contactId)) {
		const message = reminderEmail(env, pins, await prayerToken(env, pins.map((pin) => pin.id)));
		try {
			await sendEmail(env, contactId, message.subject, message.html);
			await store(env).markReminded(pins.map((pin) => pin.id), today);
		} catch (error) {
			console.error('Prayer Map reminder failed', contactId, error);
		}
	}
	const finished = await store(env).dueWrapUps();
	for (const [contactId, items] of byContact(finished, (item) => item.pin.contactId)) {
		const message = wrapUpEmail(env, items);
		try {
			await sendEmail(env, contactId, message.subject, message.html);
			await store(env).markWrapped(items.map((item) => item.pin.id));
		} catch (error) {
			console.error('Prayer Map wrap up failed', contactId, error);
		}
	}
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname.replace(/\/+$/, '') || '/';
		if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

		if (request.method === 'GET' && path === '/api/pins') return json(await store(env).publicMap(previousMonth(Date.now())), 200, 'public, max-age=10');
		if (request.method === 'POST' && path === '/api/pins') return submit(request, env, ctx);
		if (request.method === 'POST' && path === '/api/prayed') return prayed(request, env);

		const places = path.match(/^\/api\/places\/([A-Za-z]{2})$/);
		if (request.method === 'GET' && places?.[1]) {
			const lists = placeLists(places[1].toUpperCase());
			return lists ? json(lists, 200, 'public, max-age=86400') : json({ error: 'Unknown state' }, 404);
		}

		const zip = path.match(/^\/api\/zip\/(\d{5})$/);
		if (request.method === 'GET' && zip?.[1]) {
			const found = resolveZip(zip[1]);
			return found ? json({ zip: found.place, city: found.city, state: found.state, label: found.label }, 200, 'public, max-age=86400') : json({ error: 'Unknown ZIP code' }, 404);
		}

		if (request.method === 'GET' && path === '/admin') {
			return new Response(adminPage(), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
		}
		if (request.method === 'GET' && path === '/admin/api/pins') {
			if (!isAdmin(request, env)) return json({ error: 'Not allowed' }, 403);
			return json({ pins: await store(env).all(), now: Date.now() });
		}
		const action = path.match(/^\/admin\/api\/pins\/([0-9a-f-]{36})\/([a-z]+)$/);
		if (request.method === 'POST' && action?.[1] && action[2]) return moderate(request, env, action[1], action[2]);

		if (path === '/') return json({ ok: true, service: 'Church. Prayer Map' });
		return json({ error: 'Not found' }, 404);
	},

	async scheduled(_controller, env, ctx): Promise<void> {
		ctx.waitUntil(sendDailyEmails(env));
	}
} satisfies ExportedHandler<Env>;
