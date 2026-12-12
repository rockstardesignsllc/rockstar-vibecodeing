/** One place to reach whichever phone system a dealership connected. */
import type { Env } from '../../types';
import * as calldrip from './calldrip';
import * as goto from './goto';
import * as ringcentral from './ringcentral';
import type { Audio, ExternalCall, OAuthSource, OAuthTokens, PhoneLink } from './types';

export { fromWebhook as calldripCall } from './calldrip';
export { transcribe, unlabeledTranscript } from './transcribe';

/** Access tokens are renewed this long before they expire. */
const RENEW_BEFORE_MS = 5 * 60 * 1000;

export const configured = (env: Env, source: OAuthSource): boolean => (source === 'ringcentral' ? ringcentral.configured(env) : goto.configured(env));

export const authorizeUrl = (env: Env, source: OAuthSource, state: string): string => (source === 'ringcentral' ? ringcentral.authorizeUrl(env, state) : goto.authorizeUrl(env, state));

export const exchange = (env: Env, source: OAuthSource, code: string): Promise<OAuthTokens> => (source === 'ringcentral' ? ringcentral.exchange(env, code) : goto.exchange(env, code));

export const needsRenewal = (link: PhoneLink): boolean => Date.now() > link.expires_at - RENEW_BEFORE_MS;

export const renew = (env: Env, link: PhoneLink): Promise<OAuthTokens> => (link.source === 'ringcentral' ? ringcentral.refresh(env, link) : goto.refresh(env, link));

export const recentCalls = (env: Env, link: PhoneLink, since: number): Promise<ExternalCall[]> =>
	link.source === 'ringcentral' ? ringcentral.recentCalls(env, link, since) : goto.recentCalls(link, since);

/** Fills in details a phone system gives only per call, for calls about to be scored. */
export const describe = (link: PhoneLink, call: ExternalCall): Promise<ExternalCall> => (call.source === 'goto' ? goto.describe(link, call) : Promise.resolve(call));

/** A call's recording. Calldrip's needs no sign-in; the others use the dealership's connection. */
export function audio(env: Env, link: PhoneLink | undefined, source: ExternalCall['source'], stored: string): Promise<Audio> {
	if (source === 'calldrip') return calldrip.audio(stored);
	if (!link || link.source !== source) throw new Error(`${source} is no longer connected`);
	return source === 'ringcentral' ? ringcentral.audio(env, link, stored) : goto.audio(link, stored);
}
