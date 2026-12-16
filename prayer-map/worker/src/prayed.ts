import type { Env } from './types';

/** Most pins one "I prayed today" link can carry (matches the per person limit). */
const MAX_PINS = 10;
const SIGNATURE_LENGTH = 16;
const encoder = new TextEncoder();

async function signature(env: Env, pinId: string): Promise<string> {
	const key = await crypto.subtle.importKey('raw', encoder.encode(env.ADMIN_KEY ?? ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
	const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`prayed:${pinId}`));
	return [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, SIGNATURE_LENGTH);
}

/** "id.sig~id.sig": proves the link came from a reminder email, so only that person can count a prayer. Null without ADMIN_KEY. */
export async function prayerToken(env: Env, pinIds: string[]): Promise<string | null> {
	if (!env.ADMIN_KEY || pinIds.length === 0) return null;
	const parts = await Promise.all(pinIds.slice(0, MAX_PINS).map(async (id) => `${id}.${await signature(env, id)}`));
	return parts.join('~');
}

/** The pin ids in a token whose signatures check out. */
export async function verifiedPinIds(env: Env, token: string): Promise<string[]> {
	if (!env.ADMIN_KEY) return [];
	const ids: string[] = [];
	for (const part of token.split('~').slice(0, MAX_PINS)) {
		const match = part.match(/^([0-9a-f-]{36})\.([0-9a-f]{16})$/);
		if (match?.[1] && match[2] && (await signature(env, match[1])) === match[2]) ids.push(match[1]);
	}
	return ids;
}
