/**
 * RingCentral: the dealership's admin signs in once (OAuth authorization code). We read the company call log for
 * calls with a recording and download each recording. RingCentral charges nothing for these API calls (API License
 * Agreement 3.1); its own AI transcription APIs are paid, so we transcribe the audio ourselves.
 * Docs: developers.ringcentral.com/guide/voice/call-log and /guide/voice/call-log/recordings.
 */
import type { Env } from '../../types';
import { PhoneError, audioFrom, basic, callId, isRecord, num, str, tokenAnswer, type Audio, type ExternalCall, type OAuthTokens, type PhoneLink } from './types';

const DEFAULT_SERVER = 'https://platform.ringcentral.com';
const PER_PAGE = 250;
const MAX_PAGES = 4;

const server = (env: Env): string => (env.RINGCENTRAL_SERVER || DEFAULT_SERVER).replace(/\/$/, '');

export const configured = (env: Env): boolean => Boolean(env.RINGCENTRAL_CLIENT_ID && env.RINGCENTRAL_CLIENT_SECRET);

export const redirectUri = (env: Env): string => `${env.COACH_BASE_URL}/coach/connect/ringcentral/callback`;

export function authorizeUrl(env: Env, state: string): string {
	const query = new URLSearchParams({ response_type: 'code', client_id: env.RINGCENTRAL_CLIENT_ID ?? '', redirect_uri: redirectUri(env), state });
	return `${server(env)}/restapi/oauth/authorize?${query}`;
}

async function token(env: Env, form: Record<string, string>): Promise<OAuthTokens> {
	const response = await fetch(`${server(env)}/restapi/oauth/token`, {
		method: 'POST',
		headers: { authorization: basic(env.RINGCENTRAL_CLIENT_ID ?? '', env.RINGCENTRAL_CLIENT_SECRET ?? ''), 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
		body: new URLSearchParams(form)
	});
	const answer = await tokenAnswer(response, 'RingCentral');
	return { access_token: str(answer.access_token), refresh_token: str(answer.refresh_token), expires_at: Date.now() + num(answer.expires_in) * 1000, account: '' };
}

export const exchange = (env: Env, code: string): Promise<OAuthTokens> => token(env, { grant_type: 'authorization_code', code, redirect_uri: redirectUri(env) });

/** RingCentral refresh tokens last a week and change on every refresh; the 5 minute poll keeps them fresh. */
export const refresh = (env: Env, link: PhoneLink): Promise<OAuthTokens> => token(env, { grant_type: 'refresh_token', refresh_token: link.refresh_token });

async function get(env: Env, link: PhoneLink, url: string): Promise<unknown> {
	const response = await fetch(url.startsWith('http') ? url : `${server(env)}${url}`, { headers: { authorization: `Bearer ${link.access_token}`, accept: 'application/json' } });
	const text = await response.text();
	if (!response.ok) throw new PhoneError(response.status, `RingCentral call log answered ${response.status}: ${text.slice(0, 300)}`);
	return JSON.parse(text);
}

const party = (value: unknown): { phone: string; name: string } => (isRecord(value) ? { phone: str(value.phoneNumber) || str(value.extensionNumber), name: str(value.name) } : { phone: '', name: '' });

/** One call log record with a recording, as an ExternalCall. */
function toCall(raw: unknown): ExternalCall | null {
	if (!isRecord(raw) || !isRecord(raw.recording)) return null;
	const audio = str(raw.recording.contentUri);
	const id = str(raw.id);
	if (!audio || !id) return null;
	const inbound = str(raw.direction).toLowerCase() === 'inbound';
	const from = party(raw.from);
	const to = party(raw.to);
	const staff = inbound ? to : from;
	const customer = inbound ? from : to;
	return {
		id: callId('rc', id),
		source: 'ringcentral',
		at: str(raw.startTime),
		direction: inbound ? 'inbound' : 'outbound',
		from: from.phone,
		to: to.phone,
		duration: num(raw.duration),
		staff_name: staff.name,
		staff_email: '',
		customer_name: customer.name,
		audio
	};
}

/** The company's recorded voice calls since a moment, newest first. Needs the ReadCallLog permission (an admin's sign-in). */
export async function recentCalls(env: Env, link: PhoneLink, since: number): Promise<ExternalCall[]> {
	const calls: ExternalCall[] = [];
	for (let page = 1; page <= MAX_PAGES; page++) {
		const query = new URLSearchParams({ dateFrom: new Date(since).toISOString(), type: 'Voice', recordingType: 'All', view: 'Simple', perPage: String(PER_PAGE), page: String(page) });
		const answer = await get(env, link, `/restapi/v1.0/account/~/call-log?${query}`);
		const records = isRecord(answer) && Array.isArray(answer.records) ? answer.records : [];
		for (const record of records) {
			const call = toCall(record);
			if (call) calls.push(call);
		}
		if (records.length < PER_PAGE) break;
	}
	return calls;
}

/** A recording's audio. Needs the ReadCallRecording permission. */
export async function audio(env: Env, link: PhoneLink, contentUri: string): Promise<Audio> {
	const response = await fetch(contentUri, { headers: { authorization: `Bearer ${link.access_token}` } });
	return audioFrom(response, 'RingCentral');
}
