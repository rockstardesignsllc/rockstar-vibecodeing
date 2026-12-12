/** Where a dealership's calls come from. HighLevel is the default; the others are the dealership's own phone system. */
export const PHONE_SOURCES = ['highlevel', 'ringcentral', 'goto', 'calldrip'] as const;
export type PhoneSource = (typeof PHONE_SOURCES)[number];

/** Phone systems a dealership connects by signing in (OAuth). Calldrip pushes calls to a webhook instead. */
export const OAUTH_SOURCES = ['ringcentral', 'goto'] as const;
export type OAuthSource = (typeof OAUTH_SOURCES)[number];
export const isOAuthSource = (value: unknown): value is OAuthSource => OAUTH_SOURCES.some(s => s === value);

export const PHONE_LABELS: Record<PhoneSource, string> = { highlevel: 'Rockstar', ringcentral: 'RingCentral', goto: 'GoTo Connect', calldrip: 'Calldrip' };

/** A signed-in phone system. Stored in the dealership's DealerCoach and never returned by any route. */
export interface PhoneLink {
	source: OAuthSource;
	access_token: string;
	refresh_token: string;
	/** Epoch ms the access token stops working. */
	expires_at: number;
	/** The phone system's account id (GoTo's account key). Empty for RingCentral, whose calls are read as "~". */
	account: string;
	connected_at: string;
	/** The last error reading calls, cleared by the next good read. */
	error: string;
}

/** What the setup page and help page show about a connected phone system. */
export interface PhoneStatus {
	source: OAuthSource;
	connected_at: string;
	error: string;
}

/** A recorded call from a dealership's own phone system, ready to transcribe and score. */
export interface ExternalCall {
	/** Our id for the call: a source prefix and the phone system's id, letters and digits only. */
	id: string;
	source: Exclude<PhoneSource, 'highlevel'>;
	/** ISO time the call started. */
	at: string;
	direction: 'inbound' | 'outbound';
	from: string;
	to: string;
	duration: number;
	/** Who answered or placed the call for the dealership, as the phone system names them. May be empty. */
	staff_name: string;
	staff_email: string;
	customer_name: string;
	/** Where the recording is: a RingCentral content URI, a GoTo recording id, or Calldrip's recording URL. */
	audio: string;
}

/** Letters and digits only, so an id fits the dashboard's call links. */
export const callId = (prefix: string, raw: string): string => {
	const clean = raw.replace(/[^A-Za-z0-9]/g, '');
	return `${prefix}${clean.padStart(10, '0')}`.slice(0, 40);
};

export interface OAuthTokens {
	access_token: string;
	refresh_token: string;
	expires_at: number;
	account: string;
}

export class PhoneError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
export const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '');
export const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : typeof value === 'string' && value.trim() && Number.isFinite(Number(value)) ? Number(value) : 0);

/** Basic auth header for an OAuth client. */
export const basic = (id: string, secret: string): string => `Basic ${btoa(`${id}:${secret}`)}`;

/** Reads a token endpoint's answer. */
export async function tokenAnswer(response: Response, name: string): Promise<Record<string, unknown>> {
	const text = await response.text();
	if (!response.ok) throw new PhoneError(response.status, `${name} sign-in answered ${response.status}: ${text.slice(0, 300)}`);
	const parsed: unknown = JSON.parse(text);
	if (!isRecord(parsed) || !str(parsed.access_token)) throw new PhoneError(502, `${name} sign-in returned no access token`);
	return parsed;
}

/** A recording's bytes and type. */
export interface Audio {
	bytes: ArrayBuffer;
	type: string;
}

export async function audioFrom(response: Response, name: string): Promise<Audio> {
	if (!response.ok) throw new PhoneError(response.status, `${name} recording answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
	return { bytes: await response.arrayBuffer(), type: response.headers.get('content-type')?.split(';')[0]?.trim() || 'audio/mpeg' };
}
