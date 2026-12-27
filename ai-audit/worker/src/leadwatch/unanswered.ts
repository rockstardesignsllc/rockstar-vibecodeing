/**
 * Unanswered text alert. Every 10 minutes, a watched dealership's texts that have waited 15 minutes with nothing after
 * them are emailed to one person there. It reads conversations only and never texts a customer.
 *
 * It does not depend on the AI agent: the stalled-conversation alerts start from the agent's own follow-up, so they stay
 * quiet when the agent never answers (Wildcat, 2026-12-26).
 */
import type { DealerCoach } from '../coach/dealer';
import { notifyMat } from '../coachdemo';
import * as ghl from '../coach/ghl';
import type { Env } from '../types';

interface Watch {
	locationId: string;
	dealership: string;
	/** The dealership's own contact record for the person alerted, which holds their email address. */
	recipientContactId: string;
	/** Their contact record in the Rockstar sub-account, which sends the alert. */
	senderContactId: string;
	timeZone: string;
}

const WATCHES: readonly Watch[] = [{ locationId: '6205zrhddscNmdtODZ0P', dealership: 'Wildcat', recipientContactId: 'zzFZT5QG6A8IDlY6TeEf', senderContactId: 'xPjzRkyHpgA1zyiONpYI', timeZone: 'America/New_York' }];

const MINUTE_MS = 60 * 1000;
const WAIT_MS = 15 * MINUTE_MS;
/** A text that arrives late in the evening is still reported the next morning, and nothing older is. */
const MAX_AGE_MS = 18 * 60 * MINUTE_MS;
/** Alerts go out from 10:15 AM, after the morning follow-ups, until 9 PM in the dealership's time zone. */
const FIRST_MINUTE = 10 * 60 + 15;
const LAST_MINUTE = 21 * 60;
const STAFF_TAGS = new Set(['staff', 'vendor', 'team', 'lender']);
/** Replies that need no answer: opt-outs, thanks and message reactions. */
const NO_REPLY_NEEDED = /^(?:(?:stop(?: texting(?: me)?)?|unsubscribe|cancel|end|quit)|(?:(?:ok(?:ay)?|k|great|thanks?(?: (?:you|u))?(?: so much)?|thx|ty)(?:[\s,.!]+|$))+|\p{Extended_Pictographic}+)[\s.!]*$|^(?:liked|loved|laughed at|emphasized|removed .+ from) [“"]/iu;
/** A bare number from a sold customer is a review rating. From anyone else it can be a time or a choice. */
const RATING = /^[1-5][\s.!]*$/;

const needsReply = (text: ghl.WaitingText): boolean => {
	const body = text.body.trim();
	const tags = text.tags.map(tag => tag.toLowerCase());
	return !tags.some(tag => STAFF_TAGS.has(tag)) && !NO_REPLY_NEEDED.test(body) && !(tags.includes('sold') && RATING.test(body));
};

/** Minutes past midnight in a time zone. */
export function minuteOfDay(at: number, timeZone: string): number {
	const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
	const value = (type: string): number => Number(parts.find(p => p.type === type)?.value ?? 0);
	return value('hour') * 60 + value('minute');
}

export const alertingHours = (now: number, timeZone: string): boolean => {
	const minute = minuteOfDay(now, timeZone);
	return minute >= FIRST_MINUTE && minute < LAST_MINUTE;
};

/** The waiting texts that are due for an alert: past the wait, not too old, newer than the watch and not yet reported. */
export function dueTexts(texts: ghl.WaitingText[], now: number, since: number, reported: Record<string, number>): ghl.WaitingText[] {
	return texts.filter(
		t =>
			t.at > since &&
			now - t.at >= WAIT_MS &&
			now - t.at <= MAX_AGE_MS &&
			reported[t.conversationId] !== t.at &&
			needsReply(t)
	);
}

const escapeHtml = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function alertEmail(watch: Watch, appUrl: string, due: ghl.WaitingText[], now: number): { subject: string; html: string } {
	const rows = due.map(t => {
		const link = `${appUrl}/v2/location/${watch.locationId}/contacts/detail/${t.contactId}`;
		return `<li><a href="${escapeHtml(link)}">${escapeHtml(t.name || 'Unknown contact')}</a> ${escapeHtml(t.phone)}, waiting ${Math.round((now - t.at) / MINUTE_MS)} minutes: “${escapeHtml(t.body.slice(0, 200))}”</li>`;
	});
	const count = `${due.length} customer text${due.length === 1 ? '' : 's'}`;
	return {
		subject: `${watch.dealership}: ${count} waiting on a reply`,
		html: `<p>${count} ${due.length === 1 ? 'has' : 'have'} had no reply for 15 minutes or more. Please call or text.</p><ul>${rows.join('')}</ul>`
	};
}

const coach = (env: Env, watch: Watch): DurableObjectStub<DealerCoach> => env.DEALER_COACH.get(env.DEALER_COACH.idFromName(watch.locationId));

/** A failed check is otherwise silent, so Mat is emailed, once a day for each distinct error. */
async function reportFailure(env: Env, watch: Watch, message: string, now: number): Promise<void> {
	console.error(JSON.stringify({ unanswered: 'error', location: watch.locationId, message }));
	if (!(await coach(env, watch).noteUnansweredFailure(`${new Date(now).toISOString().slice(0, 10)} ${message}`))) return;
	await notifyMat(env, `${watch.dealership}: the unanswered text alert is failing`, `<p>${escapeHtml(message)}</p>`);
}

/**
 * Sends from the Rockstar sub-account: HighLevel refuses API email to an address that has unsubscribed in the
 * dealership's sub-account.
 */
async function sendAlert(env: Env, watch: Watch, access: ghl.Dealer, email: { subject: string; html: string }): Promise<void> {
	const rockstar = await env.DEALER_COACH.get(env.DEALER_COACH.idFromName(env.HIGHLEVEL_LOCATION_ID)).leadWatchAccess();
	if (!rockstar) throw new Error('the Rockstar sub-account is not set up in Call Coach, so there is no token to send with');
	const recipient = (await ghl.contact(access, watch.recipientContactId)).email;
	if (!recipient) throw new Error('the person to alert has no email address on their contact');
	await ghl.sendEmail(rockstar, watch.senderContactId, email.subject, email.html, [], '', recipient);
}

async function sweep(env: Env, watch: Watch, now: number): Promise<void> {
	const stub = coach(env, watch);
	const access = await stub.leadWatchAccess();
	if (!access) throw new Error('not set up in Call Coach, so there is no token for it');
	const { since, reported } = await stub.unansweredState(now);
	const due = dueTexts(await ghl.waitingTexts(access), now, since, reported);
	if (due.length === 0) return;
	const email = alertEmail(watch, env.COACH_APP_URL, due, now);
	await sendAlert(env, watch, access, email);
	await stub.markUnanswered(due.map(t => [t.conversationId, t.at]), now - MAX_AGE_MS);
	console.log(JSON.stringify({ unanswered: 'alerted', location: watch.locationId, count: due.length }));
}

export async function alertUnansweredTexts(env: Env, now = Date.now()): Promise<void> {
	for (const watch of WATCHES) {
		if (!alertingHours(now, watch.timeZone)) continue;
		try {
			await sweep(env, watch, now);
		} catch (error) {
			await reportFailure(env, watch, error instanceof Error ? error.message : String(error), now);
		}
	}
}
