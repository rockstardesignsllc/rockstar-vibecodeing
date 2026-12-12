/**
 * GoTo Connect: the dealership's admin (Super Admin, or a user with View Reports) signs in once. We list the account's
 * calls from the Call Events Report API, keep the ones with a recording, and download each recording. GoTo states
 * that API use costs nothing ("Your use of the APIs does not cost you anything", developer.goto.com FAQ).
 * The scopes are chosen on the OAuth client in the GoTo Developer Center: call reports (cr.v1.read) and recordings.
 * Docs: developer.goto.com/guides/GoToConnect/16_CallEventsReport. Where GoTo puts the recording id on a report is not
 * documented in one place, so it is looked for under the names GoTo uses (recordingId, recordingIds, recordings).
 */
import type { Env } from '../../types';
import { PhoneError, audioFrom, basic, callId, isRecord, str, tokenAnswer, type Audio, type ExternalCall, type OAuthTokens, type PhoneLink } from './types';

const AUTH = 'https://authentication.logmeininc.com/oauth';
const API = 'https://api.goto.com';
/** Older GoTo admin API that answers the signed-in user's account key. */
const ME_URLS = ['https://api.getgo.com/admin/rest/v1/me', `${API}/admin/rest/v1/me`];
const PAGE_SIZE = 100;
const MAX_PAGES = 5;
const MAX_DEPTH = 6;

export const configured = (env: Env): boolean => Boolean(env.GOTO_CLIENT_ID && env.GOTO_CLIENT_SECRET);

export const redirectUri = (env: Env): string => `${env.COACH_BASE_URL}/coach/connect/goto/callback`;

export function authorizeUrl(env: Env, state: string): string {
	const query = new URLSearchParams({ response_type: 'code', client_id: env.GOTO_CLIENT_ID ?? '', redirect_uri: redirectUri(env), state });
	return `${AUTH}/authorize?${query}`;
}

async function token(env: Env, form: Record<string, string>): Promise<{ tokens: OAuthTokens; answer: Record<string, unknown> }> {
	const response = await fetch(`${AUTH}/token`, {
		method: 'POST',
		headers: { authorization: basic(env.GOTO_CLIENT_ID ?? '', env.GOTO_CLIENT_SECRET ?? ''), 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
		body: new URLSearchParams(form)
	});
	const answer = await tokenAnswer(response, 'GoTo');
	const expires = Number(answer.expires_in);
	return {
		answer,
		tokens: { access_token: str(answer.access_token), refresh_token: str(answer.refresh_token), expires_at: Date.now() + (Number.isFinite(expires) ? expires : 3600) * 1000, account: str(answer.account_key) || str(answer.accountKey) }
	};
}

/** The account key: on the token answer when GoTo includes it, else from the signed-in user's profile. */
async function accountKey(accessToken: string): Promise<string> {
	for (const url of ME_URLS) {
		const response = await fetch(url, { headers: { authorization: `Bearer ${accessToken}`, accept: 'application/json' } }).catch(() => null);
		if (!response?.ok) continue;
		const me: unknown = await response.json().catch(() => null);
		const key = isRecord(me) ? str(me.accountKey) || str(me.account_key) : '';
		if (key) return key;
	}
	return '';
}

export async function exchange(env: Env, code: string): Promise<OAuthTokens> {
	const { tokens } = await token(env, { grant_type: 'authorization_code', code, redirect_uri: redirectUri(env) });
	const account = tokens.account || (await accountKey(tokens.access_token));
	if (!account) throw new PhoneError(502, 'GoTo did not say which account this sign-in belongs to. Sign in as a GoTo Connect Super Admin and try again.');
	return { ...tokens, account };
}

export async function refresh(env: Env, link: PhoneLink): Promise<OAuthTokens> {
	const { tokens } = await token(env, { grant_type: 'refresh_token', refresh_token: link.refresh_token });
	return { ...tokens, refresh_token: tokens.refresh_token || link.refresh_token, account: link.account };
}

async function get(link: PhoneLink, path: string): Promise<unknown> {
	const response = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${link.access_token}`, accept: 'application/json' } });
	const text = await response.text();
	if (!response.ok) throw new PhoneError(response.status, `GoTo ${path.split('?')[0]} answered ${response.status}: ${text.slice(0, 300)}`);
	return text ? JSON.parse(text) : {};
}

/** Every recording id anywhere in a report: recordingId, recordingIds, recording_id, or recordings[].id. */
function recordingIds(value: unknown, depth = 0, found: string[] = []): string[] {
	if (depth > MAX_DEPTH) return found;
	if (Array.isArray(value)) {
		for (const item of value) recordingIds(item, depth + 1, found);
		return found;
	}
	if (!isRecord(value)) return found;
	for (const [key, inner] of Object.entries(value)) {
		const name = key.toLowerCase();
		if ((name === 'recordingid' || name === 'recording_id') && str(inner)) found.push(str(inner));
		else if ((name === 'recordingids' || name === 'recording_ids') && Array.isArray(inner)) inner.forEach(id => str(id) && found.push(str(id)));
		else if (name === 'recordings' && Array.isArray(inner)) inner.forEach(r => (isRecord(r) && str(r.id) ? found.push(str(r.id)) : recordingIds(r, depth + 1, found)));
		else recordingIds(inner, depth + 1, found);
	}
	return [...new Set(found)];
}

const PHONE = /^\+?\d[\d\s().-]{6,}$/;

/** The first phone-number-looking value in an object. */
function phoneIn(value: unknown, depth = 0): string {
	if (depth > MAX_DEPTH) return '';
	if (typeof value === 'string') return PHONE.test(value.trim()) ? value.trim() : '';
	const inner = Array.isArray(value) ? value : isRecord(value) ? Object.values(value) : [];
	for (const item of inner) {
		const found = phoneIn(item, depth + 1);
		if (found) return found;
	}
	return '';
}

function toCall(raw: unknown): ExternalCall | null {
	if (!isRecord(raw)) return null;
	const space = str(raw.conversationSpaceId);
	const audio = recordingIds(raw)[0] ?? '';
	if (!space || !audio) return null;
	const created = Date.parse(str(raw.callCreated));
	const ended = Date.parse(str(raw.callEnded));
	const inbound = str(raw.direction).toUpperCase() !== 'OUTBOUND';
	const caller = phoneIn(raw.caller);
	return {
		id: callId('gt', space),
		source: 'goto',
		at: Number.isFinite(created) ? new Date(created).toISOString() : str(raw.callCreated),
		direction: inbound ? 'inbound' : 'outbound',
		from: inbound ? caller : '',
		to: inbound ? '' : caller,
		duration: Number.isFinite(created) && Number.isFinite(ended) ? Math.max(0, Math.round((ended - created) / 1000)) : 0,
		staff_name: '',
		staff_email: '',
		customer_name: '',
		audio: `${space} ${audio}`
	};
}

/** The account's calls with a recording since a moment. */
export async function recentCalls(link: PhoneLink, since: number): Promise<ExternalCall[]> {
	const calls: ExternalCall[] = [];
	let marker = '';
	for (let page = 0; page < MAX_PAGES; page++) {
		const query = new URLSearchParams({ accountKey: link.account, startTime: new Date(since).toISOString(), endTime: new Date().toISOString(), pageSize: String(PAGE_SIZE) });
		if (marker) query.set('pageMarker', marker);
		const answer = await get(link, `/call-events-report/v1/report-summaries?${query}`);
		const items = isRecord(answer) && Array.isArray(answer.items) ? answer.items : [];
		for (const item of items) {
			const call = toCall(item);
			if (call) calls.push(call);
		}
		marker = isRecord(answer) ? str(answer.nextPageMarker) : '';
		if (!marker || items.length === 0) break;
	}
	return calls;
}

const fullName = (participant: Record<string, unknown>): string => {
	const type = isRecord(participant.type) ? participant.type : {};
	return [str(participant.userFirstName) || str(type.userFirstName), str(participant.userLastName) || str(type.userLastName)].filter(Boolean).join(' ') || str(type.name);
};

/** Fills in who answered and who called from the call's full report, read only for calls about to be scored. */
export async function describe(link: PhoneLink, call: ExternalCall): Promise<ExternalCall> {
	const space = call.audio.split(' ')[0] ?? '';
	const report = await get(link, `/call-events-report/v1/reports/${encodeURIComponent(space)}`).catch(() => null);
	const participants = isRecord(report) && Array.isArray(report.participants) ? report.participants.filter(isRecord) : [];
	const kind = (p: Record<string, unknown>): string => (isRecord(p.type) ? str(p.type.value) : '').toUpperCase();
	const line = participants.find(p => kind(p) === 'LINE' && fullName(p));
	const outside = participants.find(p => kind(p) !== 'LINE' && phoneIn(p));
	const customerPhone = (outside ? phoneIn(outside) : '') || call.from || call.to;
	return {
		...call,
		staff_name: line ? fullName(line) : '',
		customer_name: outside ? str(isRecord(outside.type) ? outside.type.name : '') : '',
		from: call.direction === 'inbound' ? customerPhone : call.from,
		to: call.direction === 'outbound' ? customerPhone : call.to
	};
}

/** A recording's audio. GoTo answers with the audio, a redirect to it, or a JSON body holding its address. */
export async function audio(link: PhoneLink, stored: string): Promise<Audio> {
	const recording = stored.split(' ')[1] ?? stored;
	const response = await fetch(`${API}/recording/v1/recordings/${encodeURIComponent(recording)}/content`, { headers: { authorization: `Bearer ${link.access_token}` } });
	if (response.ok && (response.headers.get('content-type') ?? '').includes('json')) {
		const body: unknown = await response.json();
		const url = isRecord(body) ? str(body.url) || str(body.downloadUrl) || str(body.contentUrl) : '';
		if (!url) throw new PhoneError(502, 'GoTo returned no recording address');
		return audioFrom(await fetch(url), 'GoTo');
	}
	return audioFrom(response, 'GoTo');
}
