/**
 * The first touch a new internet lead gets the moment it lands: an email (when the lead has an address) and a text
 * (when it has a phone) that name the vehicle and offer two real open times on the dealer's sales calendar, the email
 * with the booking link as well. The dealer's workflow sends the text, inside its own send window; this module only
 * writes it. Leads that name no vehicle get the AI opener line (see opener.ts) instead of times, as every dealer's
 * no-vehicle opener does.
 */
import type { AdfLead } from './types';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
/** The first offered time is at least this far away, so the customer has time to read and drive in. */
const FIRST_SLOT_LEAD_MS = 60 * MINUTE_MS;
/** The second offered time is at least this long after the first, so the two choices are really different. */
const SLOT_SPREAD_MS = 3 * HOUR_MS;
/** How far ahead the calendar is read for open times. */
export const SLOT_WINDOW_MS = 4 * 24 * HOUR_MS;

export interface FirstTouchMessage {
	subject: string;
	html: string;
	/** The email as plain text, for the CRM note. */
	text: string;
	sms: string;
	/** The two times offered, as written in the messages. Empty when the lead named no vehicle. */
	times: string;
}

export interface FirstTouchInput {
	dealer_name: string;
	first_name: string;
	/** The salesperson the contact is assigned to, empty when nobody is yet. */
	rep_name: string;
	lead: AdfLead | null;
	/** Open times on the sales calendar, epoch milliseconds. Empty when the calendar could not be read. */
	slots: number[];
	booking_url: string;
	/** For a lead that names no vehicle: the AI's answer to the customer's comments, ending in a question. */
	opener_line: string;
	now: number;
	time_zone: string;
}

export function vehicleName(lead: AdfLead | null): string {
	const v = lead?.vehicle;
	if (!v || !(v.make.trim() || v.model.trim())) return '';
	return [v.year, v.make, v.model].map(part => part.trim()).filter(Boolean).join(' ');
}

const escape = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function localParts(at: number, timeZone: string): { day: string; weekday: string; hour: number } {
	const parts = Object.fromEntries(
		new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long', hour: '2-digit', hourCycle: 'h23' })
			.formatToParts(new Date(at))
			.map(p => [p.type, p.value])
	);
	return { day: `${parts.year}-${parts.month}-${parts.day}`, weekday: parts.weekday ?? '', hour: Number(parts.hour) };
}

/** "2:00 PM today", "10:30 AM tomorrow" or "Saturday at 10:00 AM", in the dealer's time zone. */
export function slotLabel(at: number, now: number, timeZone: string): string {
	const time = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(new Date(at));
	const slot = localParts(at, timeZone);
	if (slot.day === localParts(now, timeZone).day) return `${time} today`;
	if (slot.day === localParts(now + 24 * HOUR_MS, timeZone).day) return `${time} tomorrow`;
	return `${slot.weekday} at ${time}`;
}

/** Two open times: the first at least an hour out, the second at least three hours after it when the calendar allows. */
export function pickSlots(slots: number[], now: number): number[] {
	const open = slots.filter(at => at >= now + FIRST_SLOT_LEAD_MS);
	const first = open[0];
	if (first === undefined) return [];
	const second = open.find(at => at >= first + SLOT_SPREAD_MS) ?? open.find(at => at > first);
	return second === undefined ? [first] : [first, second];
}

/** Two choices without exact times, for when the calendar can't be read. The store is closed Sundays, so Monday stands in. */
function fallbackTimes(now: number, timeZone: string): string {
	const today = localParts(now, timeZone);
	const tomorrow = localParts(now + 24 * HOUR_MS, timeZone).weekday === 'Sunday' ? 'Monday' : 'tomorrow';
	if (today.weekday !== 'Sunday' && today.hour < 14) return `later this afternoon or ${tomorrow} morning`;
	return `${tomorrow} morning or ${tomorrow} afternoon`;
}

export function offeredTimes(input: Pick<FirstTouchInput, 'slots' | 'now' | 'time_zone'>): string {
	const picked = pickSlots(input.slots, input.now).map(at => slotLabel(at, input.now, input.time_zone));
	if (picked.length === 2) return `${picked[0]} or ${picked[1]}`;
	return fallbackTimes(input.now, input.time_zone);
}

/** Texts go out 8 AM to 9 PM dealer time; one written outside that window is read the next morning. */
const TEXT_START_HOUR = 8;
const TEXT_END_HOUR = 21;

/** The moment the text will be read: now inside the texting window, else about 8 AM the next morning. */
export function textMoment(now: number, timeZone: string): number {
	const { hour } = localParts(now, timeZone);
	if (hour >= TEXT_END_HOUR) return now + (24 - hour + TEXT_START_HOUR) * HOUR_MS;
	if (hour < TEXT_START_HOUR) return now + (TEXT_START_HOUR - hour) * HOUR_MS;
	return now;
}

export function firstTouch(input: FirstTouchInput): FirstTouchMessage {
	const first = input.first_name.trim();
	const hi = first ? `Hi ${first}` : 'Hi there';
	const vehicle = vehicleName(input.lead);
	const times = vehicle ? offeredTimes(input) : '';
	/** "Today" in a text that waits for the morning means the morning's day, so its times are worded from then. */
	const textTimes = vehicle ? offeredTimes({ ...input, now: textMoment(input.now, input.time_zone) }) : '';
	const signer = input.rep_name.trim() || `The ${input.dealer_name} sales team`;

	const ask = vehicle ? `We got your request on the ${vehicle}. Would ${textTimes} work to come take a look at it?` : input.opener_line;
	const sms = `${hi}, thanks for reaching out to ${input.dealer_name}! ${ask} Reply STOP to opt out.`;

	const paragraphs = vehicle
		? [
				`Thanks for reaching out to ${input.dealer_name}. We got your request on the ${vehicle}.`,
				`Would ${times} work to come take a look at it? Just reply to this email and let us know.`,
				input.booking_url ? 'If another time is better, you can pick the one that works for you here:' : '',
				'',
				`If you have any questions about the ${vehicle}, reply here and we'll get you the answers.`
			]
		: [
				`Thanks for reaching out to ${input.dealer_name}.`,
				input.opener_line,
				input.booking_url ? 'If you would like to stop by, you can pick a time that works for you here:' : '',
				''
			];
	const button = input.booking_url
		? `<p style="margin:18px 0"><a href="${escape(input.booking_url)}" style="background:#003478;color:#ffffff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">Pick a time to visit</a></p>`
		: '';
	const body = paragraphs.map(p => (p ? `<p style="margin:0 0 14px">${escape(p)}</p>` : button)).join('\n');
	const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">
<p style="margin:0 0 14px">${escape(hi)},</p>
${body}
<p style="margin:0">${escape(signer)}<br>${escape(input.dealer_name)}</p>
</div>`;
	const text = [`${hi},`, ...paragraphs.map(p => p || (input.booking_url ? input.booking_url : '')).filter(Boolean), `${signer}\n${input.dealer_name}`].join('\n\n');
	const subject = vehicle ? `Your ${vehicle} at ${input.dealer_name}` : `Thanks for reaching out to ${input.dealer_name}`;
	return { subject, html, text, sms, times };
}
