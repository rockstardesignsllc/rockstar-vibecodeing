/**
 * Rockstar AI Audit API. The chat embed on the HighLevel audit page talks to these routes:
 *   POST /sessions                     starts an audit and returns Rex's opening message
 *   GET  /sessions/<id>                returns the transcript, so a reloaded page picks up where it left off
 *   POST /sessions/<id>/messages       {"text": "..."} sends the prospect's message and returns Rex's reply
 *   POST /sessions/<id>/redeliver      re-sends a finished audit to HighLevel (x-admin-key header = ADMIN_KEY)
 * Each audit lives in its own AuditSession Durable Object.
 *
 * The self-selling BDC demo (bdcdemo.aifordealers.com) uses the same routes under /demo:
 *   GET /demo/embed.js (the demo page itself, see demo/embed.ts),
 *   POST /demo/sessions, GET /demo/sessions/<id>, POST /demo/sessions/<id>/messages, POST /demo/sessions/<id>/redeliver
 * Each demo lives in its own DemoSession Durable Object.
 *
 * Call Coach (call scoring and coaching for dealerships) lives under /coach, see coach/routes.ts.
 * Failed wallet charges from Stripe (HighLevel drops them) are tagged on the client's contact under /billing/stripe, see billing/stripe.ts.
 * The new-lead safety net (re-starts the AI opener when a new lead got no text) lives under /leadwatch, see leadwatch/routes.ts.
 * The live lead source widget for dealership dashboards lives under /leads, see leads/routes.ts.
 *
 * New client onboarding (signup form -> Mat approves -> sub-account created) is under /coach/setup/onboard and
 * /coach/admin/onboard, see onboard/routes.ts. The cron trigger checks the signup forms every 10 minutes.
 *
 * The dealer enrollment site (dealeronboarding.rockstarcrm.app, or /enroll here) is onboard/site.ts: dealers enroll and
 * add their staff there, the lead address is made at once, and the enrollment lands on Mat's review page.
 *
 * The hidden Rex demo pages post their form to POST /coach-demo/leads, see coachdemo.ts.
 *
 * ADF lead emails (providers -> <dealer>@leads.rockstarcrm.app -> the dealer's HighLevel) and the 15 minute ADF
 * updates to dealers' own CRMs live under /adf, see adf/routes.ts. The email handler takes lead emails from
 * Cloudflare Email Routing once the leads domain points there.
 *
 * Live inventory search for dealers' AI agents (an MCP server per dealer, crawled nightly at 1 AM Central) lives under
 * /inventory, see inventory/routes.ts.
 */
import { AdfRouter } from './adf/router';
import { CrmSync } from './adf/crm';
import { handleAdf, handleLeadEmail } from './adf/routes';
import { routerStub } from './adf/stubs';
import { DealerCoach } from './coach/dealer';
import { CoachDirectory } from './coach/directory';
import { handleCoach } from './coach/routes';
import { handleLeadWatch } from './leadwatch/routes';
import { alertUnansweredTexts } from './leadwatch/unanswered';
import { handleStripe } from './billing/stripe';
import { handleLeads } from './leads/routes';
import { InventoryFetcher } from './inventory/fetcher';
import { InventoryDesk } from './inventory/store';
import { handleInventory, inventoryDesk } from './inventory/routes';
import { deliverLead, practiceNumber, readLead } from './coachdemo';
import { demoEmbed } from './demo/embed';
import { DemoSession, type DemoResult } from './demo/session';
import { sameText } from './admin';
import { OnboardDesk } from './onboard/desk';
import { desk } from './onboard/routes';
import { ENROLL_HOST, ENROLL_TEST_PREFIX, handleEnroll } from './onboard/site';
import { AuditSession, MAX_MESSAGE_CHARS, type SessionResult } from './session';
import type { Env } from './types';

export { AdfRouter, AuditSession, CoachDirectory, CrmSync, DealerCoach, DemoSession, InventoryDesk, InventoryFetcher, OnboardDesk };

const SESSION_ID = /^[0-9a-f]{64}$/;
const EVERY_TEN_MINUTES = '*/10 * * * *';
const NIGHTLY_INVENTORY_HOUR = 1;

const centralHour = (time: number): number =>
	Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date(time)));
const MAX_BODY_BYTES = MAX_MESSAGE_CHARS * 4 + 256;

const allowedOrigin = (env: Env, origin: string | null): string | null => {
	if (!origin) return null;
	return env.ALLOWED_ORIGINS.split(',')
		.map(o => o.trim())
		.filter(Boolean)
		.includes(origin)
		? origin
		: null;
};

const corsHeaders = (origin: string | null): Record<string, string> => (origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {});

const json = (status: number, body: object, origin: string | null): Response =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...corsHeaders(origin) }
	});

const fromResult = <T extends object>(result: SessionResult<T> | DemoResult<T>, origin: string | null): Response =>
	result.ok ? json(200, result.value, origin) : json(result.status, { error: result.error }, origin);

const clientKey = (request: Request): string => request.headers.get('cf-connecting-ip') ?? 'unknown';

async function readText(request: Request): Promise<string | null> {
	const body = await request.text();
	if (body.length > MAX_BODY_BYTES) return null;
	try {
		const parsed: unknown = JSON.parse(body);
		if (typeof parsed === 'object' && parsed !== null && 'text' in parsed && typeof parsed.text === 'string') return parsed.text;
	} catch {
		return null;
	}
	return null;
}

const session = (env: Env, id: string): DurableObjectStub<AuditSession> => env.AUDIT_SESSIONS.get(env.AUDIT_SESSIONS.idFromString(id));

const demo = (env: Env, id: string): DurableObjectStub<DemoSession> => env.DEMO_SESSIONS.get(env.DEMO_SESSIONS.idFromString(id));

/** The BDC demo routes, the same shape as the audit's, under /demo. */
async function handleDemo(request: Request, env: Env, parts: string[], origin: string | null): Promise<Response> {
	if (parts.length === 1 && parts[0] === 'embed.js' && request.method === 'GET') return demoEmbed();
	if (parts[0] !== 'sessions') return json(404, { error: 'not found' }, origin);
	if (parts.length === 1) {
		if (request.method !== 'POST') return json(405, { error: 'method not allowed' }, origin);
		if (!origin) return json(403, { error: 'origin not allowed' }, null);
		if (!(await env.START_LIMITER.limit({ key: clientKey(request) })).success) {
			return json(429, { error: 'Too many demos started. Please wait a minute and try again.' }, origin);
		}
		const id = env.DEMO_SESSIONS.newUniqueId().toString();
		return fromResult(await demo(env, id).start(id), origin);
	}
	const id = parts[1] ?? '';
	if (!SESSION_ID.test(id)) return json(404, { error: 'demo not found' }, origin);
	if (parts.length === 2 && request.method === 'GET') {
		if (!origin) return json(403, { error: 'origin not allowed' }, null);
		return fromResult(await demo(env, id).view(), origin);
	}
	if (parts.length === 3 && parts[2] === 'messages' && request.method === 'POST') {
		if (!origin) return json(403, { error: 'origin not allowed' }, null);
		if (!(await env.MESSAGE_LIMITER.limit({ key: clientKey(request) })).success) {
			return json(429, { error: 'Easy there! Give Rex a few seconds and send that again.' }, origin);
		}
		const text = await readText(request);
		if (text === null) return json(400, { error: 'send {"text": "..."}' }, origin);
		return fromResult(await demo(env, id).send(text), origin);
	}
	if (parts.length === 3 && parts[2] === 'redeliver' && request.method === 'POST') {
		const key = request.headers.get('x-admin-key') ?? '';
		if (!env.ADMIN_KEY || !key || !sameText(key, env.ADMIN_KEY)) return json(401, { error: 'admin key required' }, null);
		return fromResult(await demo(env, id).redeliver(), null);
	}
	return json(405, { error: 'method not allowed' }, origin);
}

/** The Rex demo page's form. The visitor gets the practice line at once; HighLevel and Mat's email follow in the background. */
async function handleCoachDemo(request: Request, env: Env, ctx: ExecutionContext, parts: string[], origin: string | null): Promise<Response> {
	if (parts.length !== 1 || parts[0] !== 'leads') return json(404, { error: 'not found' }, origin);
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' }, origin);
	if (!origin) return json(403, { error: 'origin not allowed' }, null);
	if (!(await env.START_LIMITER.limit({ key: `coach-demo:${clientKey(request)}` })).success) {
		return json(429, { error: 'Too many tries. Please wait a minute and try again.' }, origin);
	}
	const parsed = await readLead(request);
	if (!parsed.ok) return json(400, { error: parsed.error }, origin);
	if (parsed.bot) return json(200, { ok: true, phone: null }, origin);
	const number = practiceNumber(env);
	if (!number) return json(503, { error: 'The practice line is being set up. Please try again later.' }, origin);
	ctx.waitUntil(deliverLead(env, parsed.lead));
	return json(200, { ok: true, phone: number.tel, display: number.display }, origin);
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		const origin = allowedOrigin(env, request.headers.get('origin'));
		const parts = url.pathname.split('/').filter(Boolean);
		if (url.hostname === ENROLL_HOST) return handleEnroll(request, env, parts, url);
		if (parts[0] === ENROLL_TEST_PREFIX) return handleEnroll(request, env, parts.slice(1), url);

		if (request.method === 'OPTIONS') {
			if (!origin) return json(403, { error: 'origin not allowed' }, null);
			return new Response(null, {
				status: 204,
				headers: {
					...corsHeaders(origin),
					'access-control-allow-methods': 'GET, POST',
					'access-control-allow-headers': 'content-type',
					'access-control-max-age': '86400'
				}
			});
		}
		if (request.method === 'GET' && parts.length === 0) return json(200, { ok: true, service: 'rockstar-ai-audit' }, origin);
		if (parts[0] === 'demo') return handleDemo(request, env, parts.slice(1), origin);
		if (parts[0] === 'coach') return handleCoach(request, env, parts.slice(1), url);
		if (parts[0] === 'leadwatch') return handleLeadWatch(request, env, parts.slice(1));
		if (parts[0] === 'billing') return handleStripe(request, env, parts.slice(1));
		if (parts[0] === 'adf') return handleAdf(request, env, parts.slice(1), url);
		if (parts[0] === 'leads') return handleLeads(request, env, ctx, parts.slice(1), url);
		if (parts[0] === 'inventory') return handleInventory(request, env, parts.slice(1), url);
		if (parts[0] === 'coach-demo') return handleCoachDemo(request, env, ctx, parts.slice(1), origin);
		if (parts[0] !== 'sessions') return json(404, { error: 'not found' }, origin);

		if (parts.length === 1) {
			if (request.method !== 'POST') return json(405, { error: 'method not allowed' }, origin);
			if (!origin) return json(403, { error: 'origin not allowed' }, null);
			if (!(await env.START_LIMITER.limit({ key: clientKey(request) })).success) {
				return json(429, { error: 'Too many audits started. Please wait a minute and try again.' }, origin);
			}
			const id = env.AUDIT_SESSIONS.newUniqueId().toString();
			return fromResult(await session(env, id).start(id), origin);
		}

		const id = parts[1] ?? '';
		if (!SESSION_ID.test(id)) return json(404, { error: 'audit not found' }, origin);

		if (parts.length === 2 && request.method === 'GET') {
			if (!origin) return json(403, { error: 'origin not allowed' }, null);
			return fromResult(await session(env, id).view(), origin);
		}

		if (parts.length === 3 && parts[2] === 'messages' && request.method === 'POST') {
			if (!origin) return json(403, { error: 'origin not allowed' }, null);
			if (!(await env.MESSAGE_LIMITER.limit({ key: clientKey(request) })).success) {
				return json(429, { error: 'Easy there! Give Rex a few seconds and send that again.' }, origin);
			}
			const text = await readText(request);
			if (text === null) return json(400, { error: 'send {"text": "..."}' }, origin);
			return fromResult(await session(env, id).send(text), origin);
		}

		if (parts.length === 3 && parts[2] === 'redeliver' && request.method === 'POST') {
			const key = request.headers.get('x-admin-key') ?? '';
			if (!env.ADMIN_KEY || !key || !sameText(key, env.ADMIN_KEY)) return json(401, { error: 'admin key required' }, null);
			return fromResult(await session(env, id).redeliver(), null);
		}

		return json(405, { error: 'method not allowed' }, origin);
	},

	async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
		if (controller.cron === EVERY_TEN_MINUTES) {
			ctx.waitUntil(desk(env).poll());
			ctx.waitUntil(inventoryDesk(env).catchUp());
			ctx.waitUntil(routerStub(env).health());
			ctx.waitUntil(alertUnansweredTexts(env));
			return;
		}
		// The nightly inventory crawl is scheduled at both 06:00 and 07:00 UTC; only the one that is 1 AM in Chicago runs.
		if (centralHour(controller.scheduledTime) === NIGHTLY_INVENTORY_HOUR) ctx.waitUntil(inventoryDesk(env).startNightly());
	},

	async email(message: ForwardableEmailMessage, env: Env): Promise<void> {
		await handleLeadEmail(message, env);
	}
} satisfies ExportedHandler<Env>;
