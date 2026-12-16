import { focusPhrase } from './highlevel';
import { stateName } from './places';
import { dayOf } from './store';
import type { Env, PinRecord } from './types';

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

interface Button {
	href: string;
	text: string;
}

/** The map page with these query values, landing on one section of it. */
function mapLink(env: Env, params: Record<string, string>, section: string): string {
	const url = new URL(env.MAP_PAGE_URL);
	for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
	url.hash = section;
	return url.toString();
}

const button = (link: Button, background: string, color: string): string =>
	`<a href="${escapeHtml(link.href)}" style="display:inline-block;background:${background};color:${color};text-decoration:none;font-family:Arial,sans-serif;font-weight:bold;letter-spacing:1px;padding:14px 24px;text-transform:uppercase">${escapeHtml(link.text)}</a>`;

function shell(body: string, env: Env, action: Button = { href: env.MAP_PAGE_URL, text: 'See the Prayer Map' }): string {
	return `<div style="background:#f4efe6;padding:24px 12px;font-family:Georgia,'Times New Roman',serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:6px solid #c8a24a">
<div style="background:#1d2a44;padding:20px;text-align:center"><img src="${LOGO}" alt="Church." width="140" style="display:inline-block;max-width:140px"></div>
<div style="padding:28px 28px 8px;color:#1d2a44;font-size:17px;line-height:1.6">${body}</div>
<div style="padding:8px 28px 28px;text-align:center">${button(action, '#b3262d', '#ffffff')}</div>
</div></div>`;
}

const daysText = (n: number): string => (n === 1 ? '1 day' : `${n} days`);

/** One reminder per person per day, covering every commitment they have running. `prayedToken` signs the "I prayed today" button. */
export function reminderEmail(env: Env, pins: PinRecord[], prayedToken: string | null): { subject: string; html: string } {
	const now = Date.now();
	const [first] = pins;
	const name = escapeHtml(first?.firstName ?? 'friend');
	const items = pins
		.map((pin) => `<li style="margin:0 0 8px"><strong>${escapeHtml(focusPhrase(pin))}</strong> in ${escapeHtml(spokenPlace(pin))}${pin.days > 1 ? ` <span style="color:#6b6b6b">(day ${dayOf(pin, now)} of ${pin.days})</span>` : ''}</li>`)
		.join('');
	const lead =
		pins.length === 1 && first
			? `Just a reminder that we're grateful you committed to praying for <strong>${escapeHtml(focusPhrase(first))}</strong> in <strong>${escapeHtml(spokenPlace(first))}</strong>.${first.days > 1 ? ` Today's day ${dayOf(first, now)} of ${first.days}.` : ''}`
			: `Just a reminder that we're grateful you committed to praying over these today:</p><ul style="padding-left:20px;margin:0 0 16px">${items}</ul><p style="margin:0 0 16px">`;
	const body = `<p style="margin:0 0 16px">Hey ${name},</p>
<p style="margin:0 0 16px">${lead}</p>
<p style="margin:0 0 16px">Your prayers matter. God hears every one, and you're part of a whole map of people covering this country in prayer.</p>
${
	prayedToken
		? `<div style="margin:8px 0 12px;text-align:center">${button({ href: mapLink(env, { prayed: prayedToken }, 'pm-map'), text: '🙏 I Prayed Today' }, '#c8a24a', '#1d2a44')}</div>
<p style="margin:0 0 16px;text-align:center;color:#6b6b6b;font-size:14px">Tap it after you pray so we can count it on the map.</p>`
		: ''
}
<p style="margin:0">With love,<br>Church.</p>`;
	return { subject: 'A little reminder to pray today 🙏', html: shell(body, env) };
}

/** The form, filled in with the same place, focus and length, so praying again takes a few taps. */
function prayAgainLink(env: Env, pin: PinRecord): string {
	return mapLink(env, { again: '1', kind: pin.kind, state: pin.state, place: pin.place, focus: pin.focus.join(','), days: String(pin.days) }, 'pm-join');
}

function finishedLine(pin: PinRecord, prayedDays: number): string {
	const what = `<strong>${escapeHtml(focusPhrase(pin))}</strong> in <strong>${escapeHtml(spokenPlace(pin))}</strong>`;
	if (prayedDays === 0) return `Your ${daysText(pin.days)} of prayer for ${what} wrapped up.`;
	if (pin.days === 1) return `You prayed for ${what}. Great job!`;
	if (prayedDays === pin.days) return `You prayed all ${pin.days} of ${pin.days} days for ${what}. Great job!`;
	return `Great job! You prayed ${prayedDays} of ${pin.days} days for ${what}.`;
}

/** Sent the morning after a commitment ends: how it went, and an easy way to sign up again. */
export function wrapUpEmail(env: Env, finished: Array<{ pin: PinRecord; prayedDays: number }>): { subject: string; html: string } {
	const [first] = finished;
	const name = escapeHtml(first?.pin.firstName ?? 'friend');
	const lines = finished.map(({ pin, prayedDays }) => `<p style="margin:0 0 16px">${finishedLine(pin, prayedDays)}</p>`).join('');
	const body = `<p style="margin:0 0 16px">Hey ${name},</p>
${lines}
<p style="margin:0 0 16px">Thank you for standing in the gap. Every prayer you prayed was heard, and those places are better for it.</p>
<p style="margin:0 0 16px"><strong>Want to pray again?</strong> We'll fill in the same place for you, so signing back up only takes a minute.</p>
<p style="margin:0">With love,<br>Church.</p>`;
	const action: Button = { href: first ? prayAgainLink(env, first.pin) : env.MAP_PAGE_URL, text: 'Want to pray again? Click here' };
	const prayedAny = finished.some(({ prayedDays }) => prayedDays > 0);
	return { subject: prayedAny ? 'Great job praying! 🙏' : 'Thank you for praying 🙏', html: shell(body, env, action) };
}

/** Lets Mat and Dara know a pin is waiting on the moderation page. */
export function heldEmail(env: Env, pin: PinRecord): { subject: string; html: string } {
	const body = `<p style="margin:0 0 16px">A new Prayer Map pin is waiting for your review before it goes live.</p>
<p style="margin:0 0 16px"><strong>${escapeHtml(`${pin.firstName} ${pin.lastName}`)}</strong> (${escapeHtml(pin.email)})<br>${escapeHtml(pin.label)}: ${escapeHtml(focusPhrase(pin))}</p>
<p style="margin:0 0 16px">Why it's held: ${escapeHtml(pin.heldReason)}</p>
<p style="margin:0">Open <strong>Prayer Map</strong> in the church HighLevel sidebar to approve or hide it.</p>`;
	return { subject: 'Prayer Map pin needs your review', html: shell(body, env) };
}
