/**
 * Emails Mat through HighLevel, using the Rockstar Designs token. Inventory alerts used to go through Call Coach's
 * DealerCoach object; this Worker sends them itself so a Call Coach outage cannot hide a crawl failure.
 */
import type { Env } from './types';

const API = 'https://services.leadconnectorhq.com';
const API_VERSION = '2021-07-28';
const CONVERSATIONS_VERSION = '2021-04-15';
const NOTIFY_TO = 'mat@rockstarinfo.com';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

async function ghl(env: Env, method: 'GET' | 'POST', path: string, version: string, body?: object): Promise<unknown> {
	const response = await fetch(API + path, {
		method,
		headers: {
			authorization: `Bearer ${env.HIGHLEVEL_TOKEN ?? ''}`,
			version,
			accept: 'application/json',
			...(body ? { 'content-type': 'application/json' } : {})
		},
		...(body ? { body: JSON.stringify(body) } : {})
	});
	const text = await response.text();
	if (!response.ok) throw new Error(`HighLevel ${method} ${path.split('?')[0]} answered ${response.status}: ${text.slice(0, 300)}`);
	return text ? JSON.parse(text) : {};
}

async function contactForEmail(env: Env): Promise<string> {
	const query = new URLSearchParams({ locationId: env.HIGHLEVEL_LOCATION_ID, email: NOTIFY_TO });
	const found = await ghl(env, 'GET', `/contacts/search/duplicate?${query}`, API_VERSION);
	if (isRecord(found) && isRecord(found.contact) && typeof found.contact.id === 'string') return found.contact.id;
	const created = await ghl(env, 'POST', '/contacts/', API_VERSION, {
		locationId: env.HIGHLEVEL_LOCATION_ID,
		email: NOTIFY_TO,
		firstName: 'Mat',
		lastName: 'Koenig',
		source: 'Rockstar Inventory'
	});
	if (isRecord(created) && isRecord(created.contact) && typeof created.contact.id === 'string') return created.contact.id;
	throw new Error('HighLevel returned no contact id for Mat');
}

/** Sends Mat the email from the Rockstar Designs sub-account. */
export async function notifyMat(env: Env, subject: string, html: string): Promise<void> {
	if (!env.HIGHLEVEL_TOKEN) throw new Error('HIGHLEVEL_TOKEN is not set');
	const contactId = await contactForEmail(env);
	await ghl(env, 'POST', '/conversations/messages', CONVERSATIONS_VERSION, {
		type: 'Email',
		contactId,
		subject,
		html
	});
}
