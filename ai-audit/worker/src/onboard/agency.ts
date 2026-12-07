/**
 * HighLevel calls for client onboarding. Agency calls (snapshots, sub-accounts, users) use GHL_AGENCY_TOKEN, an
 * agency-level Private Integration token. Reading the signup forms and tagging the client's contact use the Worker's
 * existing Rockstar Designs token (HIGHLEVEL_TOKEN).
 */
import { HighLevelError } from '../highlevel';
import type { Env } from '../types';
import type { UserAccess } from './access';
import { isSubmission, type AccessRole, type Submission } from './signup';

const API = 'https://services.leadconnectorhq.com';
const VERSION = '2021-07-28';
const CONVERSATIONS_VERSION = '2021-04-15';
const SUBMISSION_PAGE = 100;
const LOCATION_PAGE = 100;
const MAX_LOCATION_PAGES = 20;

type Method = 'GET' | 'POST' | 'PUT';

export async function request(token: string, method: Method, path: string, body?: object, version = VERSION): Promise<unknown> {
	const response = await fetch(API + path, {
		method,
		headers: {
			authorization: `Bearer ${token}`,
			version,
			accept: 'application/json',
			...(body ? { 'content-type': 'application/json' } : {})
		},
		...(body ? { body: JSON.stringify(body) } : {})
	});
	const text = await response.text();
	if (!response.ok) throw new HighLevelError(response.status, `HighLevel ${method} ${path.split('?')[0]} answered ${response.status}: ${text.slice(0, 300)}`);
	return text ? JSON.parse(text) : {};
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export const agencyReady = (env: Env): boolean => Boolean(env.GHL_AGENCY_TOKEN && env.GHL_COMPANY_ID);

const agency = (env: Env, method: Method, path: string, body?: object): Promise<unknown> => {
	if (!agencyReady(env)) throw new HighLevelError(503, 'The agency token (GHL_AGENCY_TOKEN) is not set on the Worker yet.');
	return request(env.GHL_AGENCY_TOKEN ?? '', method, path, body);
};

const own = (env: Env, method: Method, path: string, body?: object, version = VERSION): Promise<unknown> =>
	request(env.HIGHLEVEL_TOKEN ?? '', method, path, body, version);

/** Submissions of one form in the Rockstar Designs sub-account since a date, newest first as HighLevel returns them. */
export async function formSubmissions(env: Env, formId: string, since: Date): Promise<Submission[]> {
	const query = new URLSearchParams({
		locationId: env.HIGHLEVEL_LOCATION_ID,
		formId,
		limit: String(SUBMISSION_PAGE),
		startAt: since.toISOString().slice(0, 10)
	});
	const result = await own(env, 'GET', `/forms/submissions?${query}`);
	return isRecord(result) && Array.isArray(result.submissions) ? result.submissions.filter(isSubmission) : [];
}

export interface Snapshot {
	id: string;
	name: string;
	type: string;
}

export async function snapshots(env: Env): Promise<Snapshot[]> {
	const result = await agency(env, 'GET', `/snapshots/?${new URLSearchParams({ companyId: env.GHL_COMPANY_ID ?? '' })}`);
	const list = isRecord(result) && Array.isArray(result.snapshots) ? result.snapshots.filter(isRecord) : [];
	return list.map(s => ({ id: str(s.id), name: str(s.name), type: str(s.type) })).filter(s => s.id);
}

export interface LocationSummary {
	id: string;
	name: string;
}

/** Every sub-account in the agency, for the duplicate check. */
export async function locations(env: Env): Promise<LocationSummary[]> {
	const all: LocationSummary[] = [];
	for (let page = 0; page < MAX_LOCATION_PAGES; page++) {
		const query = new URLSearchParams({ companyId: env.GHL_COMPANY_ID ?? '', limit: String(LOCATION_PAGE), skip: String(page * LOCATION_PAGE) });
		const result = await agency(env, 'GET', `/locations/search?${query}`);
		const list = isRecord(result) && Array.isArray(result.locations) ? result.locations.filter(isRecord) : [];
		all.push(...list.map(l => ({ id: str(l.id) || str(l._id), name: str(l.name) })).filter(l => l.id));
		if (list.length < LOCATION_PAGE) break;
	}
	return all;
}

export interface NewLocation {
	name: string;
	phone: string;
	email: string;
	website: string;
	address: string;
	city: string;
	state: string;
	postal_code: string;
	country: string;
	timezone: string;
	snapshot_id: string;
	prospect: { first: string; last: string; email: string };
}

export async function createLocation(env: Env, loc: NewLocation): Promise<string> {
	const optional = (key: string, value: string): Record<string, string> => (value ? { [key]: value } : {});
	const result = await agency(env, 'POST', '/locations/', {
		companyId: env.GHL_COMPANY_ID,
		name: loc.name,
		...optional('phone', loc.phone),
		...optional('email', loc.email),
		...optional('website', loc.website),
		...optional('address', loc.address),
		...optional('city', loc.city),
		...optional('state', loc.state),
		...optional('postalCode', loc.postal_code),
		country: loc.country || 'US',
		...optional('timezone', loc.timezone),
		...optional('snapshotId', loc.snapshot_id),
		prospectInfo: { firstName: loc.prospect.first, lastName: loc.prospect.last, email: loc.prospect.email }
	});
	const id = isRecord(result) ? str(result.id) || (isRecord(result.location) ? str(result.location.id) : '') : '';
	if (!id) throw new HighLevelError(502, 'HighLevel created no sub-account id');
	return id;
}

export interface NewUser {
	first: string;
	last: string;
	email: string;
	phone: string;
	role: AccessRole;
	/** Goes on the Dealership Sales Calendar's round robin. */
	receives_leads: boolean;
}

const PASSWORD_SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!@#$%&*?'];

/** A random password that meets HighLevel's rules. Nobody is told it; users set their own with "Forgot password". */
export function randomPassword(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(24));
	const all = PASSWORD_SETS.join('');
	const chars = [...bytes].map((b, i) => {
		const set = i < PASSWORD_SETS.length ? (PASSWORD_SETS[i] ?? all) : all;
		return set[b % set.length] ?? 'x';
	});
	return chars.join('');
}

export async function createUser(env: Env, locationId: string, user: NewUser, access: UserAccess): Promise<string> {
	const result = await agency(env, 'POST', '/users/', {
		companyId: env.GHL_COMPANY_ID,
		firstName: user.first,
		lastName: user.last || '-',
		email: user.email,
		password: randomPassword(),
		...(user.phone.startsWith('+') ? { phone: user.phone } : {}),
		type: 'account',
		role: user.role,
		locationIds: [locationId],
		permissions: access.permissions,
		scopes: access.scopes,
		scopesAssignedToOnly: []
	});
	return isRecord(result) ? str(result.id) : '';
}

/** Sets the sub-account features (HighLevel location permissions) that stay on. */
export const setLocationFeatures = (env: Env, locationId: string, features: string[]): Promise<unknown> =>
	agency(env, 'PUT', `/locations/${locationId}/permissions`, { permissions: features });

export interface CustomFieldValue {
	id: string;
	field_value: string;
}

export interface OwnContact {
	first: string;
	last: string;
	email: string;
	phone: string;
	company: string;
	address?: { street: string; city: string; state: string; postal_code: string; country: string };
	website?: string;
	source: string;
	fields: CustomFieldValue[];
	tags: string[];
}

/** Creates or updates a contact in Rockstar Designs (matched on email, then phone) and returns its id. */
export async function upsertOwnContact(env: Env, contact: OwnContact): Promise<string> {
	const a = contact.address;
	const result = await own(env, 'POST', '/contacts/upsert', {
		locationId: env.HIGHLEVEL_LOCATION_ID,
		firstName: contact.first,
		lastName: contact.last,
		...(contact.email ? { email: contact.email } : {}),
		...(contact.phone.startsWith('+') ? { phone: contact.phone } : {}),
		companyName: contact.company,
		...(a ? { address1: a.street, city: a.city, state: a.state, postalCode: a.postal_code, country: a.country || 'US' } : {}),
		...(contact.website ? { website: contact.website } : {}),
		source: contact.source,
		tags: contact.tags,
		customFields: contact.fields.filter(f => f.field_value !== '')
	});
	const id = isRecord(result) && isRecord(result.contact) ? str(result.contact.id) : '';
	if (!id) throw new HighLevelError(502, 'HighLevel upsert returned no contact id');
	return id;
}

export const setOwnFields = (env: Env, contactId: string, fields: CustomFieldValue[]): Promise<unknown> =>
	own(env, 'PUT', `/contacts/${contactId}`, { customFields: fields });

/** Emails a Rockstar Designs contact from Rockstar's own sending address, so the email is kept in the CRM conversation. */
export const emailOwnContact = (env: Env, contactId: string, subject: string, html: string): Promise<unknown> =>
	own(env, 'POST', '/conversations/messages', { type: 'Email', contactId, subject, html }, CONVERSATIONS_VERSION);

export const tagContact = (env: Env, contactId: string, tags: string[]): Promise<unknown> => own(env, 'POST', `/contacts/${contactId}/tags`, { tags });

export const noteContact = (env: Env, contactId: string, body: string): Promise<unknown> => own(env, 'POST', `/contacts/${contactId}/notes`, { body });
