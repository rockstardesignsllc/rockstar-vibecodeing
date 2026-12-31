import { HighLevelError } from '../highlevel';
import type { CallMessage, DealerConfig, TranscriptSentence } from './types';

const API = 'https://services.leadconnectorhq.com';
export const VERSION = '2021-07-28';
const CONVERSATIONS_VERSION = '2021-04-15';
const MAX_NOTE_CHARS = 60000;

export type Dealer = Pick<DealerConfig, 'token' | 'location_id'>;

const headers = (dealer: Dealer, version: string): Record<string, string> => ({
	authorization: `Bearer ${dealer.token}`,
	version,
	accept: 'application/json'
});

export async function request(dealer: Dealer, method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, version: string, body?: object): Promise<unknown> {
	const response = await fetch(API + path, {
		method,
		headers: { ...headers(dealer, version), ...(body ? { 'content-type': 'application/json' } : {}) },
		...(body ? { body: JSON.stringify(body) } : {})
	});
	const text = await response.text();
	if (!response.ok) throw new HighLevelError(response.status, `HighLevel ${method} ${path.split('?')[0]} answered ${response.status}: ${text.slice(0, 300)}`);
	return text ? JSON.parse(text) : {};
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const isCall = (m: unknown): m is CallMessage => isRecord(m) && typeof m.id === 'string' && typeof m.dateAdded === 'string';

const PAGE_SIZE = 500;
const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 1;
const MAX_RECENT_PAGES = 4;
/** How far back, in days, each pass of a call search reaches. A search stops at the first pass that finds the call. */
const SEARCH_REACH_DAYS = [2, 7, 30, 90];
const MAX_SEARCH_PAGES = 20;

interface CallPage {
	calls: CallMessage[];
	cursor: string;
}

interface CallWindow {
	start: number;
	end: number;
}

/**
 * One page of the sub-account's calls. HighLevel does not reliably answer newest first, so callers that need recent
 * calls pass a date window instead of trusting the order.
 */
async function callPage(dealer: Dealer, window?: CallWindow, cursor = ''): Promise<CallPage> {
	const query = new URLSearchParams({ locationId: dealer.location_id, channel: 'Call', limit: String(PAGE_SIZE), sortBy: 'createdAt', sortOrder: 'desc' });
	if (window) {
		query.set('startDate', new Date(window.start).toISOString());
		query.set('endDate', new Date(window.end).toISOString());
	}
	if (cursor) query.set('cursor', cursor);
	const result = await request(dealer, 'GET', `/conversations/messages/export?${query}`, VERSION);
	const page = isRecord(result) ? result : {};
	return { calls: Array.isArray(page.messages) ? page.messages.filter(isCall) : [], cursor: str(page.nextCursor) };
}

/** Every call in a date window, up to a page budget. Returns the calls and how many pages were read. */
async function callsIn(dealer: Dealer, window: CallWindow, maxPages: number): Promise<{ calls: CallMessage[]; pages: number }> {
	const calls: CallMessage[] = [];
	let cursor = '';
	let pages = 0;
	while (pages < maxPages) {
		const result = await callPage(dealer, window, cursor);
		pages++;
		calls.push(...result.calls);
		if (!result.cursor || result.calls.length === 0) break;
		cursor = result.cursor;
	}
	return { calls, pages };
}

const CALL_TYPES = new Set(['TYPE_CALL', 'TYPE_IVR_CALL']);
const CONVERSATION_PAGE = 100;
const CONVERSATION_MESSAGES = 30;
/** How far apart a conversation's last call time and the matching call's dateAdded may be, in ms. */
const SAME_CALL_MS = 5000;

/** The call messages of one conversation, newest first as HighLevel returns them. */
async function conversationCalls(dealer: Dealer, conversationId: string): Promise<CallMessage[]> {
	const query = new URLSearchParams({ limit: String(CONVERSATION_MESSAGES) });
	const result = await request(dealer, 'GET', `/conversations/${encodeURIComponent(conversationId)}/messages?${query}`, CONVERSATIONS_VERSION);
	const outer = isRecord(result) && isRecord(result.messages) ? result.messages : {};
	const list = Array.isArray(outer.messages) ? outer.messages : [];
	return list.filter(isCall).filter(m => CALL_TYPES.has(m.messageType ?? ''));
}

/**
 * Calls the export list leaves out. HighLevel's export skips some conversations entirely (seen on the practice line,
 * 2026-11-23), so the conversations whose last call falls in the window and has no match in the export are read directly.
 */
async function missedCalls(dealer: Dealer, window: CallWindow, exported: CallMessage[]): Promise<CallMessage[]> {
	const query = new URLSearchParams({ locationId: dealer.location_id, sortBy: 'last_message_date', sort: 'desc', limit: String(CONVERSATION_PAGE) });
	const result = await request(dealer, 'GET', `/conversations/search?${query}`, CONVERSATIONS_VERSION);
	const conversations = isRecord(result) && Array.isArray(result.conversations) ? result.conversations.filter(isRecord) : [];
	const missed: CallMessage[] = [];
	for (const conversation of conversations) {
		const id = str(conversation.id);
		const lastCall = typeof conversation.lastCallTimestamp === 'number' ? conversation.lastCallTimestamp : 0;
		if (!id || lastCall < window.start || lastCall > window.end) continue;
		const covered = exported.some(call => call.conversationId === id && Math.abs(Date.parse(call.dateAdded) - lastCall) < SAME_CALL_MS);
		if (covered) continue;
		const known = new Set(exported.map(call => call.id));
		for (const call of await conversationCalls(dealer, id)) {
			const at = Date.parse(call.dateAdded);
			if (at >= window.start && at <= window.end && !known.has(call.id)) missed.push({ ...call, locationId: call.locationId ?? dealer.location_id });
		}
	}
	return missed;
}

/** The last day of call messages in the sub-account, newest first. */
export async function recentCalls(dealer: Dealer): Promise<CallMessage[]> {
	const now = Date.now();
	const window = { start: now - RECENT_DAYS * DAY_MS, end: now };
	const { calls } = await callsIn(dealer, window, MAX_RECENT_PAGES);
	const missed = await missedCalls(dealer, window, calls).catch(error => {
		console.error(`call coach ${dealer.location_id} conversation sweep: ${error instanceof Error ? error.message : String(error)}`);
		return [];
	});
	return [...calls, ...missed].sort((x, y) => Date.parse(y.dateAdded) - Date.parse(x.dateAdded));
}

/**
 * True when the token's call list belongs to another sub-account. HighLevel answers the call list for the sub-account
 * the token was created in, whatever location id is asked for, so a token from the wrong sub-account reads the wrong calls.
 */
export async function readsAnotherLocation(dealer: Dealer): Promise<boolean> {
	const { calls } = await callPage(dealer);
	return calls.some(call => call.locationId !== undefined && call.locationId !== dealer.location_id);
}

export interface CallSearch {
	call?: CallMessage;
	looked_at: number;
	newest: string;
	oldest: string;
}

const isAnsweredInbound = (call: CallMessage): boolean => call.direction === 'inbound' && call.status === 'completed';

/** The call a conversation id most likely means: its longest answered inbound call, else its longest call. */
const bestOf = (calls: CallMessage[]): CallMessage | undefined => {
	const pool = calls.some(isAnsweredInbound) ? calls.filter(isAnsweredInbound) : calls;
	return [...pool].sort((x, y) => (y.meta?.call?.duration ?? 0) - (x.meta?.call?.duration ?? 0))[0];
};

/**
 * Finds one call by its message id, or the best call of a conversation by the conversation id, by reading the
 * sub-account's calls from the newest days backward. HighLevel refuses the single-message read to Private Integration
 * tokens, so a call the export leaves out is looked for in its conversation (for a conversation id) or among the
 * last day's conversations (for a message id).
 */
export async function findCall(dealer: Dealer, id: string): Promise<CallSearch> {
	const search: CallSearch = { looked_at: 0, newest: '', oldest: '' };
	const now = Date.now();
	let pagesLeft = MAX_SEARCH_PAGES;
	let end = now;
	for (const days of SEARCH_REACH_DAYS) {
		if (pagesLeft <= 0) break;
		const start = now - days * DAY_MS;
		const { calls, pages } = await callsIn(dealer, { start, end }, pagesLeft);
		pagesLeft -= pages;
		end = start;
		for (const call of calls) {
			search.looked_at++;
			if (!search.newest || call.dateAdded > search.newest) search.newest = call.dateAdded;
			if (!search.oldest || call.dateAdded < search.oldest) search.oldest = call.dateAdded;
		}
		const call = calls.find(c => c.id === id) ?? bestOf(calls.filter(c => c.conversationId === id));
		if (call) return { ...search, call };
	}
	const direct = await conversationCalls(dealer, id).catch(() => []);
	const fallback = bestOf(direct);
	if (fallback) return { ...search, looked_at: search.looked_at + direct.length, call: { ...fallback, locationId: fallback.locationId ?? dealer.location_id } };
	const recent = (await recentCalls(dealer).catch(() => [])).find(c => c.id === id);
	return recent ? { ...search, call: recent } : search;
}

const sentences = (result: unknown): TranscriptSentence[] => {
	if (Array.isArray(result)) return result.filter(isRecord);
	if (!isRecord(result)) return [];
	const nested = [result.transcription, result.transcript, result.data].find(Array.isArray);
	return Array.isArray(nested) ? nested.filter(isRecord) : [];
};

/**
 * The call's transcript, or an empty list when HighLevel has none (404). The route is asked under both API versions,
 * and any other refusal is thrown so a token or scope problem is reported instead of read as "no transcript".
 */
export async function transcription(dealer: Dealer, messageId: string): Promise<TranscriptSentence[]> {
	const path = `/conversations/locations/${dealer.location_id}/messages/${messageId}/transcription`;
	let refusal: HighLevelError | undefined;
	for (const version of [VERSION, CONVERSATIONS_VERSION]) {
		try {
			const found = sentences(await request(dealer, 'GET', path, version));
			if (found.length > 0) return found;
		} catch (error) {
			if (!(error instanceof HighLevelError)) throw error;
			if (error.status !== 404) refusal ??= error;
		}
	}
	if (refusal) throw refusal;
	return [];
}

/** The call recording, streamed straight from HighLevel. */
export const recording = (dealer: Dealer, messageId: string): Promise<Response> =>
	fetch(`${API}/conversations/messages/${messageId}/locations/${dealer.location_id}/recording`, { headers: headers(dealer, VERSION) });

export interface Person {
	id: string;
	first: string;
	last: string;
	email: string;
	phone: string;
}

const person = (id: string, raw: unknown): Person => {
	const r = isRecord(raw) ? raw : {};
	const full = str(r.name);
	return {
		id,
		first: str(r.firstName) || full.split(' ')[0] || '',
		last: str(r.lastName) || full.split(' ').slice(1).join(' '),
		email: str(r.email),
		phone: str(r.phone)
	};
};

/** One custom field on a HighLevel contact. GET /contacts returns `id` and `value`; some payloads also carry a key. */
export interface ContactCustomField {
	id: string;
	key: string;
	value: string;
}

export interface ContactRecord extends Person {
	/** The id of the user the contact is assigned to, empty when unassigned. */
	assigned_to: string;
	street: string;
	city: string;
	state: string;
	zip: string;
	source: string;
	/** Do Not Disturb is on for everything, or for email. */
	email_blocked: boolean;
	custom_fields: ContactCustomField[];
}

const fieldValue = (value: unknown): string => {
	if (typeof value === 'number' && Number.isFinite(value)) return String(value);
	return str(value);
};

/** Custom fields from a HighLevel contact payload. Numerical fields arrive as numbers; blanks and spaces become empty. */
export function contactCustomFields(raw: unknown): ContactCustomField[] {
	if (!Array.isArray(raw)) return [];
	return raw.filter(isRecord).flatMap(field => {
		const id = str(field.id);
		const key = str(field.key) || str(field.fieldKey);
		const value = fieldValue(field.value ?? field.field_value ?? field.fieldValue);
		return id || key ? [{ id, key, value }] : [];
	});
}

const dndActive = (settings: unknown, channel: string): boolean => {
	const entry = isRecord(settings) ? settings[channel] : undefined;
	return isRecord(entry) && str(entry.status) === 'active';
};

export async function contact(dealer: Dealer, contactId: string): Promise<ContactRecord> {
	const result = await request(dealer, 'GET', `/contacts/${contactId}`, VERSION);
	const raw = isRecord(result) && isRecord(result.contact) ? result.contact : {};
	return {
		...person(contactId, raw),
		assigned_to: str(raw.assignedTo),
		street: str(raw.address1),
		city: str(raw.city),
		state: str(raw.state),
		zip: str(raw.postalCode),
		source: str(raw.source),
		email_blocked: raw.dnd === true || dndActive(raw.dndSettings, 'Email'),
		custom_fields: contactCustomFields(raw.customFields)
	};
}

export async function user(dealer: Dealer, userId: string): Promise<Person> {
	return person(userId, await request(dealer, 'GET', `/users/${userId}`, VERSION));
}

/** Every user of the sub-account. */
export async function users(dealer: Dealer): Promise<Person[]> {
	const result = await request(dealer, 'GET', `/users/?${new URLSearchParams({ locationId: dealer.location_id })}`, VERSION);
	const found = isRecord(result) && Array.isArray(result.users) ? result.users : [];
	return found.filter(isRecord).map(u => person(str(u.id), u));
}

/**
 * The one user whose name matches the name a staff member gave on the call. A first name must match exactly, and a
 * last name narrows it when one was heard. Nobody is returned when the name fits no user or more than one.
 */
export function userNamed(people: Person[], heard: string): Person | undefined {
	const [first, ...rest] = heard.trim().toLowerCase().split(/\s+/);
	if (!first) return undefined;
	const last = rest.join(' ');
	const sameFirst = people.filter(p => p.first.toLowerCase() === first);
	const matches = last && sameFirst.some(p => p.last.toLowerCase() === last) ? sameFirst.filter(p => p.last.toLowerCase() === last) : sameFirst;
	return matches.length === 1 ? matches[0] : undefined;
}

/** The last ten digits of a phone number, which is how two US numbers are compared. Empty when there are fewer. */
export const phoneKey = (phone: string): string => {
	const digits = phone.replace(/\D/g, '');
	return digits.length >= 10 ? digits.slice(-10) : '';
};

/** Fills in a contact's name, email or company. Only the fields given are sent. */
export const updateContact = (dealer: Dealer, contactId: string, fields: { firstName?: string; lastName?: string; email?: string; companyName?: string }): Promise<unknown> =>
	request(dealer, 'PUT', `/contacts/${contactId}`, VERSION, fields);

/** Writes one contact custom field by its unique key (the part after `contact.`, like `ai_summary`). */
export const setCustomField = (dealer: Dealer, contactId: string, key: string, value: string): Promise<unknown> =>
	request(dealer, 'PUT', `/contacts/${contactId}`, VERSION, { customFields: [{ key, field_value: value }] });

const CONVERSATION_TYPES = new Set(['TYPE_SMS', 'TYPE_EMAIL', 'TYPE_WHATSAPP', 'TYPE_FACEBOOK', 'TYPE_INSTAGRAM', 'TYPE_LIVE_CHAT', 'TYPE_WEBCHAT', 'TYPE_GMB']);
const MAX_CONTACT_CONVERSATIONS = 5;

export interface ContactMessage {
	direction: 'inbound' | 'outbound';
	type: string;
	body: string;
	at: number;
}

/** The latest messages of every conversation a contact has, oldest first. Each conversation gives up to 30. */
export async function contactMessages(dealer: Dealer, contactId: string): Promise<ContactMessage[]> {
	const query = new URLSearchParams({ locationId: dealer.location_id, contactId, limit: String(MAX_CONTACT_CONVERSATIONS) });
	const found = await request(dealer, 'GET', `/conversations/search?${query}`, CONVERSATIONS_VERSION);
	const conversations = isRecord(found) && Array.isArray(found.conversations) ? found.conversations.filter(isRecord) : [];
	const messages: ContactMessage[] = [];
	for (const conversation of conversations) {
		const id = str(conversation.id);
		if (!id) continue;
		const result = await request(dealer, 'GET', `/conversations/${encodeURIComponent(id)}/messages?${new URLSearchParams({ limit: String(CONVERSATION_MESSAGES) })}`, CONVERSATIONS_VERSION);
		const outer = isRecord(result) && isRecord(result.messages) ? result.messages : {};
		const list = Array.isArray(outer.messages) ? outer.messages.filter(isRecord) : [];
		for (const m of list) {
			const at = Date.parse(str(m.dateAdded));
			if (Number.isNaN(at)) continue;
			messages.push({ direction: str(m.direction) === 'outbound' ? 'outbound' : 'inbound', type: str(m.messageType), body: str(m.body), at });
		}
	}
	return messages.sort((a, b) => a.at - b.at);
}

/** The customer-facing message types: texts, emails, live chat and social messages. Calls, notes and activity entries are left out. */
export const isConversationMessage = (m: ContactMessage): boolean => CONVERSATION_TYPES.has(m.type);

/** A conversation whose latest entry is a text from the customer. */
export interface WaitingText {
	conversationId: string;
	contactId: string;
	name: string;
	phone: string;
	tags: string[];
	body: string;
	at: number;
}

/**
 * The newest conversations that end on a customer's text, so no text, call or email has followed it. Newest first, up
 * to 100.
 */
export async function waitingTexts(dealer: Dealer): Promise<WaitingText[]> {
	const query = new URLSearchParams({
		locationId: dealer.location_id,
		lastMessageDirection: 'inbound',
		lastMessageType: 'TYPE_SMS',
		sortBy: 'last_message_date',
		sort: 'desc',
		limit: String(CONVERSATION_PAGE)
	});
	const found = await request(dealer, 'GET', `/conversations/search?${query}`, CONVERSATIONS_VERSION);
	const conversations = isRecord(found) && Array.isArray(found.conversations) ? found.conversations.filter(isRecord) : [];
	return conversations.map(c => ({
		conversationId: str(c.id),
		contactId: str(c.contactId),
		name: str(c.fullName) || str(c.contactName),
		phone: str(c.phone),
		tags: Array.isArray(c.tags) ? c.tags.map(str) : [],
		body: str(c.lastMessageBody),
		at: typeof c.lastMessageDate === 'number' ? c.lastMessageDate : 0
	}));
}

/** How many texts, emails and social messages went out to a contact at or after a moment, failed sends included. */
export async function outboundSince(dealer: Dealer, contactId: string, since: number): Promise<number> {
	return (await contactMessages(dealer, contactId)).filter(m => m.direction === 'outbound' && isConversationMessage(m) && m.at >= since).length;
}

export const addTags = (dealer: Dealer, contactId: string, tags: string[]): Promise<unknown> =>
	request(dealer, 'POST', `/contacts/${contactId}/tags`, VERSION, { tags });

export const removeTags = (dealer: Dealer, contactId: string, tags: string[]): Promise<unknown> =>
	request(dealer, 'DELETE', `/contacts/${contactId}/tags`, VERSION, { tags });

export const addNote = (dealer: Dealer, contactId: string, body: string): Promise<unknown> =>
	request(dealer, 'POST', `/contacts/${contactId}/notes`, VERSION, { body: body.slice(0, MAX_NOTE_CHARS) });

/** HighLevel can only email a contact, so each email recipient gets a contact record. Returns its id. */
export async function contactForEmail(dealer: Dealer, email: string, first: string, last: string): Promise<string> {
	const query = new URLSearchParams({ locationId: dealer.location_id, email });
	const found = await request(dealer, 'GET', `/contacts/search/duplicate?${query}`, VERSION);
	if (isRecord(found) && isRecord(found.contact) && typeof found.contact.id === 'string') return found.contact.id;
	const created = await request(dealer, 'POST', '/contacts/', VERSION, {
		locationId: dealer.location_id,
		email,
		...(first ? { firstName: first } : {}),
		...(last ? { lastName: last } : {}),
		source: 'Rockstar Call Coach'
	});
	if (isRecord(created) && isRecord(created.contact) && typeof created.contact.id === 'string') return created.contact.id;
	throw new HighLevelError(502, 'HighLevel returned no contact id for an email recipient');
}

/**
 * Emails a contact through HighLevel. `from` is the sender address (a user of the sub-account); empty uses the location's
 * default. `to` sends to another of the person's addresses than the contact's main one.
 */
export const sendEmail = (dealer: Dealer, contactId: string, subject: string, html: string, cc: string[], from = '', to = ''): Promise<unknown> =>
	request(dealer, 'POST', '/conversations/messages', CONVERSATIONS_VERSION, {
		type: 'Email',
		contactId,
		subject,
		html,
		...(from ? { emailFrom: from } : {}),
		...(to ? { emailTo: to } : {}),
		...(cc.length ? { emailCc: cc } : {})
	});

/**
 * Open booking times of a calendar between two moments, as epoch milliseconds, earliest first. Needs the token's
 * calendars.readonly scope.
 */
export async function freeSlots(dealer: Dealer, calendarId: string, from: number, to: number, timeZone: string): Promise<number[]> {
	const query = new URLSearchParams({ startDate: String(from), endDate: String(to), timezone: timeZone });
	const result = await request(dealer, 'GET', `/calendars/${encodeURIComponent(calendarId)}/free-slots?${query}`, CONVERSATIONS_VERSION);
	const days = isRecord(result) ? Object.values(result).filter(isRecord) : [];
	return days
		.flatMap(day => (Array.isArray(day.slots) ? day.slots : []))
		.map(slot => Date.parse(str(slot)))
		.filter(at => !Number.isNaN(at))
		.sort((a, b) => a - b);
}

/** The sub-account's custom values, by name. Needs the token's locations/customValues.readonly scope. */
export async function customValues(dealer: Dealer): Promise<Array<{ name: string; value: string }>> {
	const result = await request(dealer, 'GET', `/locations/${dealer.location_id}/customValues`, VERSION);
	const list = isRecord(result) && Array.isArray(result.customValues) ? result.customValues : [];
	return list.filter(isRecord).map(v => ({ name: str(v.name), value: str(v.value) }));
}

/** Confirms the token works for this sub-account and returns the sub-account's name and timezone. */
export async function location(dealer: Dealer): Promise<{ name: string; timezone: string }> {
	const result = await request(dealer, 'GET', `/locations/${dealer.location_id}`, VERSION);
	const loc = isRecord(result) && isRecord(result.location) ? result.location : {};
	return { name: str(loc.name), timezone: str(loc.timezone) };
}
