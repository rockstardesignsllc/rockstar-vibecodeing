/**
 * Failed wallet charges from Stripe.
 *   POST /billing/stripe   (Stripe webhook, signed with STRIPE_WEBHOOK_SECRET)
 *
 * HighLevel throws away a failed wallet recharge completely: Stripe shows the failed payment, but HighLevel has no
 * transaction for it, so no workflow can trigger on it (Nik Lakhani, 2026-12-07). Failed subscriptions, invoices and
 * order forms are recorded by HighLevel itself and handled by its own Payment Failed workflow, so this route only acts
 * on wallet recharges ("Manual Recharge for Location Wallet" / "Auto-Recharge for Sub-Account ...") made through
 * the Rockstar Designs sub-account's Stripe.
 *
 * It finds the contact by the payment's receipt email in Rockstar Designs, adds a tag and a note:
 *   - auto-recharge failed  -> "payment failed"                (starts the full 24-hour pause / day-6 delete-alert flow)
 *   - manual top-up failed  -> "payment failed - manual topup" (friendly "try another card" note only; Mat's call 2026-12-08)
 */
import { sameText } from '../admin';
import { addNote, addTags, call, HighLevelError } from '../highlevel';
import type { Env } from '../types';

export const TAG_FAILED = 'payment failed';
export const TAG_FAILED_MANUAL = 'payment failed - manual topup';
const TOLERANCE_SECONDS = 300;
const MAX_BODY_BYTES = 512_000;

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

const hex = (buffer: ArrayBuffer): string => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Checks Stripe's `Stripe-Signature` header (t=...,v1=...) against the raw body. */
export async function validSignature(secret: string, header: string, body: string, nowSeconds: number): Promise<boolean> {
	const parts = header.split(',').map((p) => p.trim().split('='));
	const t = parts.find(([k]) => k === 't')?.[1] ?? '';
	const signatures = parts.filter(([k]) => k === 'v1').map(([, v]) => v ?? '');
	const timestamp = Number(t);
	if (!t || !Number.isFinite(timestamp) || signatures.length === 0) return false;
	if (Math.abs(nowSeconds - timestamp) > TOLERANCE_SECONDS) return false;
	const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
	const expected = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`)));
	return signatures.some((s) => sameText(s, expected));
}

export type RechargeKind = 'manual' | 'auto' | null;

/** Which kind of wallet recharge a payment description is, or null when it is not a wallet recharge. */
export function rechargeKind(description: string): RechargeKind {
	if (!/recharge/i.test(description)) return null;
	return /manual/i.test(description) ? 'manual' : 'auto';
}

export interface FailedRecharge {
	kind: Exclude<RechargeKind, null>;
	email: string;
	amount: string;
	reason: string;
	paymentIntent: string;
	card: string;
	description: string;
}

/** The failed wallet recharge in a Stripe event, or null when the event is anything else. */
export function failedRecharge(event: unknown, locationId: string): FailedRecharge | null {
	if (!isRecord(event) || event.type !== 'payment_intent.payment_failed') return null;
	const pi = isRecord(event.data) && isRecord(event.data.object) ? event.data.object : null;
	if (!pi) return null;
	const metadata = isRecord(pi.metadata) ? pi.metadata : {};
	if (str(metadata.locationId) !== locationId) return null;
	const description = str(pi.description);
	const kind = rechargeKind(description);
	if (!kind) return null;
	const error = isRecord(pi.last_payment_error) ? pi.last_payment_error : {};
	const method = isRecord(error.payment_method) ? error.payment_method : isRecord(pi.payment_method) ? pi.payment_method : {};
	const card = isRecord(method.card) ? method.card : {};
	const amount = typeof pi.amount === 'number' ? (pi.amount / 100).toFixed(2) : '';
	const currency = str(pi.currency).toUpperCase() || 'USD';
	return {
		kind,
		email: str(pi.receipt_email).trim().toLowerCase(),
		amount: amount ? `${currency === 'USD' ? '$' : currency + ' '}${amount}` : '',
		reason: [str(error.message), str(error.decline_code) || str(error.code)].filter(Boolean).join(' / '),
		paymentIntent: str(pi.id),
		card: card.last4 ? `${str(card.brand)} ending ${str(card.last4)}` : '',
		description
	};
}

export function noteText(f: FailedRecharge): string {
	const head =
		f.kind === 'manual'
			? 'Stripe: a MANUAL wallet top-up failed. Nothing is owed; the client saw the decline on screen. Friendly "try another card" note only.'
			: 'Stripe: a wallet AUTO-RECHARGE failed. The failed-payment flow starts (24-hour pause warning, day-6 delete alert to Mat).';
	return [
		head,
		`Amount: ${f.amount || 'unknown'}`,
		`Card: ${f.card || 'unknown'}`,
		`Decline reason: ${f.reason || 'not given'}`,
		`Description: ${f.description}`,
		`Stripe payment: https://dashboard.stripe.com/payments/${f.paymentIntent}`,
		'HighLevel does not record failed wallet charges, so this note came from the Stripe webhook (Rockstar Worker /billing/stripe).'
	].join('\n');
}

async function contactIdByEmail(env: Env, email: string): Promise<string> {
	const result = (await call(env, '/contacts/upsert', { locationId: env.HIGHLEVEL_LOCATION_ID, email })) as { contact?: { id?: string } };
	const id = result.contact?.id;
	if (!id) throw new HighLevelError(502, 'HighLevel upsert returned no contact id');
	return id;
}

export async function handleStripe(request: Request, env: Env, parts: string[]): Promise<Response> {
	if (parts.length !== 1 || parts[0] !== 'stripe') return json(404, { error: 'not found' });
	if (request.method !== 'POST') return json(405, { error: 'method not allowed' });
	if (!env.STRIPE_WEBHOOK_SECRET) return json(503, { error: 'not configured' });
	const body = await request.text();
	if (body.length > MAX_BODY_BYTES) return json(413, { error: 'too large' });
	const signature = request.headers.get('stripe-signature') ?? '';
	if (!(await validSignature(env.STRIPE_WEBHOOK_SECRET, signature, body, Math.floor(Date.now() / 1000)))) return json(400, { error: 'bad signature' });

	let event: unknown;
	try {
		event = JSON.parse(body);
	} catch {
		return json(400, { error: 'bad json' });
	}
	const failed = failedRecharge(event, env.HIGHLEVEL_LOCATION_ID);
	if (!failed) return json(200, { ok: true, ignored: true });
	if (!failed.email) {
		console.warn('billing/stripe: failed recharge with no receipt email', failed.paymentIntent);
		return json(200, { ok: true, ignored: 'no email' });
	}
	try {
		const contactId = await contactIdByEmail(env, failed.email);
		await addNote(env, contactId, noteText(failed));
		await addTags(env, contactId, [failed.kind === 'manual' ? TAG_FAILED_MANUAL : TAG_FAILED]);
		return json(200, { ok: true, contact_id: contactId, kind: failed.kind });
	} catch (error) {
		console.error('billing/stripe: HighLevel update failed', failed.paymentIntent, error);
		// A 500 makes Stripe retry the event later.
		return json(500, { error: 'highlevel update failed' });
	}
}
