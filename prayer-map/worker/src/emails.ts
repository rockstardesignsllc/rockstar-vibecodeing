import { focusPhrase } from './highlevel';
import { stateName } from './places';
import type { Env, PinRecord } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
const LOGO = 'https://assets.rockstarinfo.com/church/email/church-logo-white.png';

const escapeHtml = (text: string): string =>
	text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);

/** "Kalamazoo, Michigan" in full, the way a person would say it. */
export function spokenPlace(pin: PinRecord): string {
	const state = stateName(pin.state);
	if (pin.kind === 'state') return state;
	if (pin.kind === 'community') return `the ${pin.label.replace(/, [A-Z]{2} \d{5}$/, '')} community, ${state}`;
	return `${pin.label.replace(/, [A-Z]{2}$/, '')}, ${state}`;
}

function dayOf(pin: PinRecord): number {
	return Math.min(pin.days, Math.floor((Date.now() - pin.createdAt) / DAY_MS) + 1);
}

function shell(body: string, env: Env): string {
	return `<div style="background:#f4efe6;padding:24px 12px;font-family:Georgia,'Times New Roman',serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:6px solid #c8a24a">
<div style="background:#1d2a44;padding:20px;text-align:center"><img src="${LOGO}" alt="Church." width="140" style="display:inline-block;max-width:140px"></div>
<div style="padding:28px 28px 8px;color:#1d2a44;font-size:17px;line-height:1.6">${body}</div>
<div style="padding:8px 28px 28px;text-align:center"><a href="${env.MAP_PAGE_URL}" style="display:inline-block;background:#b3262d;color:#ffffff;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold;letter-spacing:1px;padding:12px 22px;text-transform:uppercase">See the Prayer Map</a></div>
</div></div>`;
}

/** One reminder per person per day, covering every commitment they have running. */
export function reminderEmail(env: Env, pins: PinRecord[]): { subject: string; html: string } {
	const [first] = pins;
	const name = escapeHtml(first?.firstName ?? 'friend');
	const items = pins
		.map((pin) => `<li style="margin:0 0 8px"><strong>${escapeHtml(focusPhrase(pin))}</strong> in ${escapeHtml(spokenPlace(pin))}${pin.days > 1 ? ` <span style="color:#6b6b6b">(day ${dayOf(pin)} of ${pin.days})</span>` : ''}</li>`)
		.join('');
	const lead =
		pins.length === 1 && first
			? `Just a reminder that we're grateful you committed to praying for <strong>${escapeHtml(focusPhrase(first))}</strong> in <strong>${escapeHtml(spokenPlace(first))}</strong>.${first.days > 1 ? ` Today's day ${dayOf(first)} of ${first.days}.` : ''}`
			: `Just a reminder that we're grateful you committed to praying over these today:</p><ul style="padding-left:20px;margin:0 0 16px">${items}</ul><p style="margin:0 0 16px">`;
	const body = `<p style="margin:0 0 16px">Hey ${name},</p>
<p style="margin:0 0 16px">${lead}</p>
<p style="margin:0 0 16px">Your prayers matter. God hears every one, and you're part of a whole map of people covering this country in prayer.</p>
<p style="margin:0">With love,<br>Church.</p>`;
	return { subject: 'A little reminder to pray today 🙏', html: shell(body, env) };
}

/** Lets Mat and Dara know a pin is waiting on the moderation page. */
export function heldEmail(env: Env, pin: PinRecord): { subject: string; html: string } {
	const body = `<p style="margin:0 0 16px">A new Prayer Map pin is waiting for your review before it goes live.</p>
<p style="margin:0 0 16px"><strong>${escapeHtml(`${pin.firstName} ${pin.lastName}`)}</strong> (${escapeHtml(pin.email)})<br>${escapeHtml(pin.label)}: ${escapeHtml(focusPhrase(pin))}</p>
<p style="margin:0 0 16px">Why it's held: ${escapeHtml(pin.heldReason)}</p>
<p style="margin:0">Open <strong>Prayer Map</strong> in the church HighLevel sidebar to approve or hide it.</p>`;
	return { subject: 'Prayer Map pin needs your review', html: shell(body, env) };
}
