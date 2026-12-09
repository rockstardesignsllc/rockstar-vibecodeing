/**
 * New-lead safety net.
 *   POST /leadwatch/<location>/check   {"contact_id", "tag"?, "lookback_minutes"?}   (x-leadwatch-key: LEAD_WATCH_KEY)
 *
 * A dealership's lead workflow waits a few minutes after a new lead's AI tag is added, then calls this route. When no
 * text, email or social message has gone out to the contact since then, the tag is removed and added again so the AI
 * agent's outbound trigger fires once more, the contact gets the retry tag and a note says what happened. HighLevel
 * occasionally drops a tag trigger (Wildcat, 2026-12-02), which left a new lead with no first text at all.
 * The dealership's token comes from its Call Coach setup, so a dealership must be set up there first.
 */
import { sameText } from '../admin';
import type { DealerCoach } from '../coach/dealer';
import * as ghl from '../coach/ghl';
import { HighLevelError, isContactGone } from '../highlevel';
import type { Env } from '../types';

const LOCATION_ID = /^[A-Za-z0-9]{10,40}$/;
const CONTACT_ID = /^[A-Za-z0-9]{10,40}$/;
/** HighLevel's standard webhook sends the whole contact, custom fields included, along with contact_id. */
const MAX_BODY_BYTES = 256_000;
const MAX_TAG_CHARS = 100;
export const DEFAULT_TRIGGER_TAG = 'adf lead received';
export const RETRY_TAG = 'ai opener retried';
/** How far back a sent message counts as the lead's first contact. The workflow calls about 10 minutes after the tag. */
const DEFAULT_LOOKBACK_MINUTES = 30;
/**
 * A workflow with a time window (McCloskey, Coastal: 8 AM to 9 PM) can call the next morning about a lead whose opener
 * went out the evening before, so it may ask for a longer look back, up to 16 hours.
 */
const MIN_LOOKBACK_MINUTES = 5;
const MAX_LOOKBACK_MINUTES = 16 * 60;

export type LeadWatchOutcome = 'opener_sent' | 'no_phone' | 'refired' | 'contact_gone';

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

const dealer = (env: Env, locationId: string): DurableObjectStub<DealerCoach> => env.DEALER_COACH.get(env.DEALER_COACH.idFromName(locationId));

/** A JSON object body of at most 256 KB, or null. */
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
	const body = await request.text();
	if (body.length > MAX_BODY_BYTES) return null;
	try {
		const parsed: unknown = JSON.parse(body);
		return isRecord(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

/** The look back in minutes from `lookback_minutes` (number or text, top level or custom data), clamped; 30 when absent. */
export function lookbackMinutes(value: unknown): number {
	const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value.trim()) : NaN;
	if (!Number.isFinite(n)) return DEFAULT_LOOKBACK_MINUTES;
	return Math.min(MAX_LOOKBACK_MINUTES, Math.max(MIN_LOOKBACK_MINUTES, Math.round(n)));
}

async function check(access: { token: string; location_id: string }, contactId: string, tag: string, lookback: number): Promise<LeadWatchOutcome> {
	const contact = await ghl.contact(access, contactId);
	if (!contact.phone) return 'no_phone';
	if ((await ghl.outboundSince(access, contactId, Date.now() - lookback * 60 * 1000)) > 0) return 'opener_sent';
	await ghl.removeTags(access, contactId, [tag]);
	await ghl.addTags(access, contactId, [tag, RETRY_TAG]);
	await ghl.addNote(access, contactId, `Rockstar safety net: no text had gone out to this new lead when it was checked, so the "${tag}" tag was added again to restart the AI opener.`);
	return 'refired';
}

export async function handleLeadWatch(request: Request, env: Env, parts: string[]): Promise<Response> {
	const locationId = parts[0] ?? '';
	if (parts.length !== 2 || parts[1] !== 'check' || !LOCATION_ID.test(locationId)) return json(404, { error: 'not found' });
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
	const key = request.headers.get('x-leadwatch-key') ?? '';
	if (!env.LEAD_WATCH_KEY || !key || !sameText(key, env.LEAD_WATCH_KEY)) return json(401, { error: 'key required' });

	const body = await readJsonBody(request);
	const contactId = body ? text(body.contact_id, 40) : '';
	if (!CONTACT_ID.test(contactId)) return json(400, { error: 'send {"contact_id": "..."}' });
	const custom = body && isRecord(body.customData) ? body.customData : {};
	const tag = (body ? text(body.tag, MAX_TAG_CHARS) || text(custom.tag, MAX_TAG_CHARS) : '') || DEFAULT_TRIGGER_TAG;
	const lookback = lookbackMinutes(body?.lookback_minutes ?? custom.lookback_minutes);

	const access = await dealer(env, locationId).leadWatchAccess();
	if (!access) return json(404, { error: 'This dealership is not set up in Call Coach, so there is no token for it.' });
	try {
		const outcome = await check(access, contactId, tag, lookback);
		console.log(JSON.stringify({ leadwatch: outcome, location: locationId, contact: contactId }));
		return json(200, { outcome });
	} catch (error) {
		if (isContactGone(error)) {
			console.log(JSON.stringify({ leadwatch: 'contact_gone', location: locationId, contact: contactId }));
			return json(200, { outcome: 'contact_gone' });
		}
		const status = error instanceof HighLevelError ? error.status : 500;
		const message = error instanceof Error ? error.message : String(error);
		console.error(JSON.stringify({ leadwatch: 'error', location: locationId, contact: contactId, status, message }));
		return json(502, { error: message });
	}
}
