import type { Env, PinRecord } from './types';

const API = 'https://services.leadconnectorhq.com';
const API_VERSION = '2021-07-28';
const SOURCE = 'Prayer Map';
export const TAG_PRAYER_MAP = 'prayer-map';
export const TAG_LADIES_NIGHT = 'ladies-prayer-night';
export const TAG_HELD = 'prayer-map-held';

interface UpsertResponse {
	contact?: { id?: string };
}

export class HighLevelError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
		this.name = 'HighLevelError';
	}
}

export const highLevelReady = (env: Env): boolean => Boolean(env.HIGHLEVEL_TOKEN && env.HIGHLEVEL_LOCATION_ID);

async function post(env: Env, path: string, body: object): Promise<unknown> {
	const response = await fetch(API + path, {
		method: 'POST',
		headers: {
			authorization: `Bearer ${env.HIGHLEVEL_TOKEN ?? ''}`,
			version: API_VERSION,
			'content-type': 'application/json',
			accept: 'application/json'
		},
		body: JSON.stringify(body)
	});
	const text = await response.text();
	if (!response.ok) throw new HighLevelError(response.status, `HighLevel ${path} answered ${response.status}: ${text.slice(0, 300)}`);
	return text ? (JSON.parse(text) as unknown) : {};
}

const dateLabel = (ms: number): string =>
	new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ms);

/** "healing and schools" */
export function focusPhrase(pin: PinRecord): string {
	const parts = pin.focus.map((f) => (f === 'Ladies Prayer Night' ? 'Ladies Prayer Night' : f.toLowerCase()));
	if (parts.length <= 1) return parts[0] ?? '';
	return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Creates or updates the person's contact, tags it, and notes what they committed to. Returns the contact id. */
export async function syncContact(env: Env, pin: PinRecord): Promise<string> {
	const upsert = (await post(env, '/contacts/upsert', {
		locationId: env.HIGHLEVEL_LOCATION_ID,
		firstName: pin.firstName,
		lastName: pin.lastName,
		email: pin.email,
		phone: pin.phone,
		source: SOURCE
	})) as UpsertResponse;
	const contactId = upsert.contact?.id;
	if (!contactId) throw new HighLevelError(500, 'HighLevel upsert returned no contact id');

	const tags = [TAG_PRAYER_MAP];
	if (pin.focus.includes('Ladies Prayer Night')) tags.push(TAG_LADIES_NIGHT);
	if (pin.status === 'held') tags.push(TAG_HELD);
	await post(env, `/contacts/${contactId}/tags`, { tags });

	const lines = [
		`🙏 Prayer Map: praying over ${pin.label} for ${focusPhrase(pin)}.`,
		`Commitment: ${pin.days === 1 ? '1 day' : `${pin.days} days`}, ${dateLabel(pin.createdAt)} to ${dateLabel(pin.endsAt)} Central.`,
		`Daily reminder email: ${pin.reminders ? 'yes' : 'no'}.`
	];
	if (pin.status === 'held') lines.push(`Held for review: ${pin.heldReason}`);
	await post(env, `/contacts/${contactId}/notes`, { body: lines.join('\n') });
	return contactId;
}

export async function sendEmail(env: Env, contactId: string, subject: string, html: string): Promise<void> {
	await post(env, '/conversations/messages', { type: 'Email', contactId, subject, html });
}
