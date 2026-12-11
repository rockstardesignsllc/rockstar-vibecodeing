/** Request helpers shared by the ADF admin and dashboard routes. */
import { sameText } from '../admin';
import type { AdfRouter } from './router';
import type { AdfDealer } from './types';

export const LOCATION_ID = /^[A-Za-z0-9]{10,40}$/;
export const CONTACT_ID = /^[A-Za-z0-9]{10,40}$/;
const LEAD_ADDRESS = /^[a-z0-9._%+-]+@leads\.rockstarcrm\.app$/;
export const WEBHOOK = /^https:\/\/services\.leadconnectorhq\.com\/hooks\/[A-Za-z0-9]+\/webhook-trigger\/[A-Za-z0-9-]+$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const CALENDAR_ID = /^[A-Za-z0-9]{10,40}$/;
const BOOKING_URL = /^https:\/\/[A-Za-z0-9.-]+\/\S+$/;

export const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const keyMatches = (given: string | null, expected: string | undefined): boolean => Boolean(expected && given && sameText(given, expected));

export const field = (body: Record<string, unknown>, name: string): string => (typeof body[name] === 'string' ? body[name].trim() : '');

const MAX_SUMMARY_EMAILS = 10;

/** `summary_emails` as a list of lowercase addresses, from a JSON array or a comma-separated string. */
function summaryEmails(body: Record<string, unknown>): string[] {
	const raw = body.summary_emails;
	const parts = Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : typeof raw === 'string' ? raw.split(/[,;\s]+/) : [];
	return [...new Set(parts.map(p => p.trim().toLowerCase()).filter(Boolean))];
}

/** A dealer from an admin or dashboard body, or the list of what is wrong with it. */
export function readDealer(body: Record<string, unknown>): AdfDealer | string[] {
	const address = field(body, 'address').toLowerCase();
	const handler = field(body, 'handler');
	const crmEmail = field(body, 'crm_email');
	const managers = summaryEmails(body);
	const quiet = typeof body.quiet_hours === 'number' ? body.quiet_hours : 0;
	/** A newly enrolled dealer has neither yet; its leads are held until both are saved. */
	const notConnected = !field(body, 'location_id') && !field(body, 'webhook');
	const problems = [
		LEAD_ADDRESS.test(address) ? '' : 'address must be <name>@leads.rockstarcrm.app',
		field(body, 'name') ? '' : 'name is required',
		notConnected || LOCATION_ID.test(field(body, 'location_id')) ? '' : 'location_id must be the HighLevel sub-account id',
		notConnected || WEBHOOK.test(field(body, 'webhook')) ? '' : 'webhook must be a HighLevel inbound webhook URL',
		handler === 'cloudflare' || handler === 'aws' ? '' : 'handler must be "cloudflare" or "aws"',
		!crmEmail || EMAIL.test(crmEmail) ? '' : 'crm_email does not look like an email address',
		managers.every(m => EMAIL.test(m)) ? '' : 'summary_emails must be email addresses',
		managers.length <= MAX_SUMMARY_EMAILS ? '' : `summary_emails takes at most ${MAX_SUMMARY_EMAILS} addresses`,
		Number.isInteger(quiet) && quiet >= 0 && quiet <= 24 * 14 ? '' : 'quiet_hours must be a whole number from 0 to 336',
		body.paused === undefined || typeof body.paused === 'boolean' ? '' : 'paused must be true or false',
		!field(body, 'first_touch_calendar_id') || CALENDAR_ID.test(field(body, 'first_touch_calendar_id')) ? '' : 'first_touch_calendar_id must be a HighLevel calendar id',
		!field(body, 'booking_url') || BOOKING_URL.test(field(body, 'booking_url')) ? '' : 'booking_url must be an https link'
	].filter(Boolean);
	if (problems.length) return problems;
	return {
		address,
		name: field(body, 'name'),
		location_id: field(body, 'location_id'),
		webhook: field(body, 'webhook'),
		handler: handler === 'cloudflare' ? 'cloudflare' : 'aws',
		crm_email: crmEmail,
		crm_vendor_code: field(body, 'crm_vendor_code'),
		summary_emails: managers,
		quiet_hours: quiet,
		paused: body.paused === true,
		first_touch_calendar_id: field(body, 'first_touch_calendar_id'),
		booking_url: field(body, 'booking_url')
	};
}

/**
 * Adds or updates a dealer from a JSON body. `original_address` names the dealer being edited when its address changes.
 * A body without `paused`, `first_touch_calendar_id`, `booking_url` or `summary_emails` keeps the dealer's current
 * value, so the dashboard's dealer form, which has none of them, never clears them.
 */
export async function saveDealerFromBody(router: DurableObjectStub<AdfRouter>, body: Record<string, unknown>): Promise<Response> {
	const dealer = readDealer(body);
	if (Array.isArray(dealer)) return json(400, { error: dealer.join('; ') });
	const previous = field(body, 'original_address').toLowerCase();
	const existing = (await router.dealers()).find(d => d.address === (previous || dealer.address));
	if (body.paused === undefined) dealer.paused = existing?.paused ?? false;
	if (body.first_touch_calendar_id === undefined) dealer.first_touch_calendar_id = existing?.first_touch_calendar_id ?? '';
	if (body.booking_url === undefined) dealer.booking_url = existing?.booking_url ?? '';
	if (body.summary_emails === undefined) dealer.summary_emails = existing?.summary_emails ?? [];
	const saved = await router.saveDealer(dealer, previous);
	return typeof saved === 'string' ? json(409, { error: saved }) : json(200, { dealer: saved });
}
