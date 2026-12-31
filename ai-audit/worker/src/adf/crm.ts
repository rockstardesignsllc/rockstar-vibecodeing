/**
 * Keeps every customer's AI summary current and sends the dealer's own CRM (ProMax at McCloskey) an ADF lead once a
 * conversation is complete.
 *
 * One CrmSync Durable Object per HighLevel contact, pinged by the dealer's workflows. A "message" ping comes on every
 * customer reply; a "complete" ping comes when the conversation is done (the customer said goodbye, the chat was handed
 * to a salesperson, or an appointment was booked). Each ping pushes the alarm 15 minutes out. When the alarm fires it
 * reads the real conversation from HighLevel, so messages that never pinged (the AI's own replies, a salesperson's
 * texts) still hold it back until 15 minutes after the last message of either side. Then, at every dealer, a fresh AI
 * summary of the whole conversation overwrites the contact's AI Summary field and is added as a note, once for each
 * quiet period that has new messages. After a complete ping, the dealer's CRM also gets the ADF, when the dealer has a
 * CRM address: the sub-account's "ADF/XML Dealer CRM Email Outbound" custom value, so the dealer can change it in
 * HighLevel, or the dealer row's `crm_email` when that value can't be read. The ADF carries the original lead (vehicle,
 * trade, source) when this router received it, the contact as HighLevel has it now, the summary and the latest
 * messages. Later sends reuse the same `id` with a higher `sequence`, which ADF CRMs read as an update. A dealer with
 * `summary_emails` also has the summary emailed to those managers after a complete ping (see summaryemail.ts), once for
 * each completed conversation that has new messages; that is how dealers whose CRM must not take ADF get the summary.
 */
import { DurableObject } from 'cloudflare:workers';
import { anthropicClient } from '../anthropic';
import { notifyMat } from '../coachdemo';
import * as ghl from '../coach/ghl';
import { isContactGone } from '../highlevel';
import type { Env } from '../types';
import { adfDate, buildAdf, type CrmLead } from './build';
import { firstTouchLead } from './contactlead';
import { firstTouch, SLOT_WINDOW_MS, vehicleName } from './firsttouch';
import { BLANK_OPENER, openerLine } from './opener';
import { routerStub } from './stubs';
import { summaryEmail } from './summaryemail';
import type { AdfDealer, AdfLead } from './types';

const MINUTE_MS = 60 * 1000;
/** Quiet time after the last message before the summary is written and the CRM gets the lead. */
export const QUIET_MS = 15 * MINUTE_MS;
const RETRY_MS = 10 * MINUTE_MS;
const MAX_FAILURES = 3;
const TRANSCRIPT_MESSAGES = 60;
const RECENT_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 600;
const MAX_COMMENTS_CHARS = 4000;
const STATE_KEY = 'state';
/** The contact custom field every dealer sub-account keeps the AI summary in (`{{contact.ai_summary}}`). */
const SUMMARY_FIELD = 'ai_summary';
/** The contact custom field the first-touch text is written to, for the dealer's workflow to send (`{{contact.first_touch_sms}}`). */
const SMS_FIELD = 'first_touch_sms';
/** The custom value every dealer sub-account carries for its CRM's ADF address, compared without case or punctuation. */
const CRM_CUSTOM_VALUE = 'adfxmldealercrmemailoutbound';
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,}$/;

type Access = { token: string; location_id: string };

export interface CrmAddress {
	email: string;
	/** Where the address came from: the HighLevel custom value, or the dealer row because the value was blank or unreadable. */
	source: 'custom_value' | 'dealer_row' | 'none';
	/** Why the custom value was not used, when it wasn't. */
	note: string;
}

/** The address the dealer's CRM takes ADF at: the sub-account's custom value first, then the dealer row. */
export async function crmAddress(access: Access | null, dealer: AdfDealer): Promise<CrmAddress> {
	const fallback = (note: string): CrmAddress => (dealer.crm_email ? { email: dealer.crm_email, source: 'dealer_row', note } : { email: '', source: 'none', note });
	if (!access) return fallback('no HighLevel token for this sub-account (Call Coach setup)');
	try {
		const values = await ghl.customValues(access);
		const value = values.find(v => v.name.toLowerCase().replace(/[^a-z]/g, '') === CRM_CUSTOM_VALUE)?.value ?? '';
		if (EMAIL.test(value)) return { email: value, source: 'custom_value', note: '' };
		return fallback(value ? `custom value is not an email address: ${value.slice(0, 80)}` : 'custom value is blank or missing');
	} catch (error) {
		return fallback(`custom value could not be read: ${error instanceof Error ? error.message.slice(0, 160) : String(error)}`);
	}
}

/** What a workflow ping says happened: a message in the conversation, or the conversation being complete. */
export type CrmPingEvent = 'message' | 'complete';

interface CrmState {
	location_id: string;
	contact_id: string;
	/** How many times the CRM has been sent this customer. The next send uses sequence + 1. */
	sequence: number;
	/** The time of the newest message the last CRM send covered. A send only goes out when there is something newer. */
	sent_through: number;
	/** The time of the newest message the last summary covered. A summary is only written when there is something newer. */
	summarized_through: number;
	/** The last summary written, reused by a CRM send when nothing new was said since. */
	summary: string;
	/** The time of the newest message the last manager summary email covered. An email only goes out when there is something newer. */
	emailed_through: number;
	/** A complete ping arrived, so the next quiet alarm also sends the dealer's CRM the ADF and the managers the summary email. */
	crm_due: boolean;
	failures: number;
	/** Set by an admin "send now": skips the quiet wait and the nothing-new checks once, and sends the CRM. */
	force: boolean;
	/** When the first-touch email went out (epoch ms), 0 before. A contact gets one first touch. */
	first_touch_at: number;
}

export type FirstTouchResult =
	| { status: 'already_sent'; at: string }
	| { status: 'not_set_up' }
	| { status: 'sent'; email: boolean; sms: boolean; times: string; crm: string };

export type CrmSendOutcome = 'summarized' | 'sent' | 'emailed' | 'waiting' | 'nothing_new' | 'not_set_up';

/** HighLevel's answer for a contact that was deleted or merged away after a ping was queued. */

const fresh = (locationId: string, contactId: string): CrmState => ({
	location_id: locationId,
	contact_id: contactId,
	sequence: 0,
	sent_through: 0,
	summarized_through: 0,
	summary: '',
	emailed_through: 0,
	crm_due: false,
	failures: 0,
	force: false,
	first_touch_at: 0
});

const SUMMARY_SYSTEM = `You write the lead summary a car dealership's sales manager reads in their CRM before calling a customer.
You get the customer's original internet lead and their conversation with the dealership (AI assistant and staff).
Write plain text only, no markdown, no bullet symbols, at most 900 characters. Cover, when the conversation says so:
the vehicle they want and how firm that is, trade-in (year, make, model, miles, payoff), how they plan to pay (cash,
finance, down payment, credit concerns), their timeline, any appointment booked or asked for, questions or objections
still open, and the best next step for the salesperson. State only what the messages show. Do not invent facts, prices
or promises. If the customer has not replied yet, say so in one sentence.`;

const clip = (value: string, max: number): string => (value.length > max ? `${value.slice(0, max - 1)}…` : value);

function localTime(at: number, timeZone: string): string {
	return new Intl.DateTimeFormat('en-US', { timeZone, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
}

const channel = (type: string): string => type.replace(/^TYPE_/, '').replace(/_/g, ' ').toLowerCase();

function transcriptLines(messages: ghl.ContactMessage[], timeZone: string): string[] {
	return messages
		.filter(m => m.body)
		.map(m => `[${localTime(m.at, timeZone)}] ${m.direction === 'inbound' ? 'Customer' : 'Dealership'} (${channel(m.type)}): ${clip(m.body.replace(/\s+/g, ' ').trim(), MAX_MESSAGE_CHARS)}`);
}

function leadText(lead: AdfLead | null): string {
	if (!lead) return 'No internet lead on file for this customer.';
	const car = (v: AdfLead['vehicle']): string => (v ? [v.status, v.year, v.make, v.model, v.trim, v.vin && `VIN ${v.vin}`, v.stock && `stock ${v.stock}`, v.price && `price ${v.price}`].filter(Boolean).join(' ') : 'none');
	return [`Source: ${lead.provider || 'unknown'}`, `Vehicle of interest: ${car(lead.vehicle)}`, `Trade-in: ${car(lead.trade)}`, `Customer comments: ${lead.comments || 'none'}`, ...lead.extras.slice(0, 20)].join('\n');
}

async function summarize(env: Env, dealerName: string, lead: AdfLead | null, transcript: string[]): Promise<string> {
	const response = await anthropicClient(env).beta.messages.create({
		model: env.MODEL,
		max_tokens: 1500,
		betas: ['server-side-fallback-2026-07-01'],
		fallbacks: 'default',
		system: [{ type: 'text', text: SUMMARY_SYSTEM, cache_control: { type: 'ephemeral' } }],
		output_config: { effort: 'low' },
		messages: [
			{
				role: 'user',
				content: [`<dealership>${dealerName}</dealership>`, '<lead>', leadText(lead), '</lead>', '<conversation>', transcript.join('\n') || 'No messages yet.', '</conversation>', 'Write the summary.'].join('\n')
			}
		]
	});
	if (response.stop_reason === 'refusal') throw new Error('the summary request was declined');
	const text = response.content.flatMap(block => (block.type === 'text' ? [block.text] : [])).join('\n').trim();
	if (!text) throw new Error('the summary came back empty');
	return clip(text, 1200);
}

export class CrmSync extends DurableObject<Env> {
	/** Reads the stored state, filling in fields that states saved before summaries existed don't have. */
	private async state(): Promise<CrmState | undefined> {
		const stored = await this.ctx.storage.get<Partial<CrmState> & Pick<CrmState, 'location_id' | 'contact_id'>>(STATE_KEY);
		return stored ? { ...fresh(stored.location_id, stored.contact_id), ...stored } : undefined;
	}

	/**
	 * Starts or restarts the 15 minute wait. A complete ping also sends the CRM when the wait ends. `force` does both at
	 * the next alarm whatever the conversation looks like.
	 */
	async ping(locationId: string, contactId: string, event: CrmPingEvent, force = false): Promise<{ send_after: string }> {
		const current = (await this.state()) ?? fresh(locationId, contactId);
		const next: CrmState = { ...current, failures: 0, crm_due: current.crm_due || event === 'complete' || force, force: current.force || force };
		await this.ctx.storage.put(STATE_KEY, next);
		const at = Date.now() + (force ? 0 : QUIET_MS);
		await this.ctx.storage.setAlarm(at);
		return { send_after: new Date(at).toISOString() };
	}

	async alarm(): Promise<void> {
		const state = await this.state();
		if (!state) return;
		try {
			const outcome = await this.send(state);
			console.log('adf crm', state.location_id, state.contact_id, outcome);
		} catch (error) {
			if (isContactGone(error)) {
				await this.ctx.storage.deleteAll();
				console.log('adf crm', state.location_id, state.contact_id, 'contact_gone');
				return;
			}
			const failures = state.failures + 1;
			const reason = error instanceof Error ? error.message : String(error);
			console.error('adf crm send failed', state.location_id, state.contact_id, failures, reason);
			const latest = (await this.state()) ?? state;
			if (failures < MAX_FAILURES) {
				await this.ctx.storage.put(STATE_KEY, { ...latest, failures });
				await this.ctx.storage.setAlarm(Date.now() + RETRY_MS);
				return;
			}
			await this.ctx.storage.put(STATE_KEY, { ...latest, failures: 0, force: false, crm_due: false });
			await routerStub(this.env).recordCrmSend({
				location_id: state.location_id,
				contact_id: state.contact_id,
				address: '',
				customer: '',
				sequence: state.sequence + 1,
				status: 'failed',
				detail: reason
			});
			await notifyMat(
				this.env,
				'ADF leads: an AI summary or CRM update did not go through',
				`<div style="font-family:Arial,sans-serif;font-size:15px;color:#111"><p>The AI summary${state.crm_due ? ' and the ADF update for the dealer\'s CRM' : ''} for HighLevel contact ${state.contact_id} (sub-account ${state.location_id}) could not be written after ${failures} tries.</p><p>Last error: ${reason.replace(/</g, '&lt;')}</p></div>`
			);
		}
	}

	private async send(initial: CrmState): Promise<CrmSendOutcome> {
		let state = initial;
		const dealer: AdfDealer | null = await routerStub(this.env).dealerAt(state.location_id);
		if (!dealer) return 'not_set_up';
		const access = await this.env.DEALER_COACH.get(this.env.DEALER_COACH.idFromName(state.location_id)).leadWatchAccess();
		if (!access) throw new Error('this dealership has no Call Coach setup, so there is no HighLevel token to read the conversation with');

		const messages = (await ghl.contactMessages(access, state.contact_id)).filter(ghl.isConversationMessage);
		const last = messages.at(-1)?.at ?? 0;
		const now = Date.now();
		if (!state.force && last && now - last < QUIET_MS) {
			await this.ctx.storage.setAlarm(last + QUIET_MS);
			return 'waiting';
		}
		const crm = state.crm_due ? await crmAddress(access, dealer) : null;
		const crmSend = Boolean(crm?.email) && (state.force || state.sequence === 0 || last > state.sent_through);
		const managers = state.crm_due ? dealer.summary_emails : [];
		const emailSend = managers.length > 0 && (state.force || state.emailed_through === 0 || last > state.emailed_through);
		const writeSummary = state.force || last > state.summarized_through || ((crmSend || emailSend) && !state.summary);
		if (!writeSummary && !crmSend && !emailSend) {
			await this.ctx.storage.put(STATE_KEY, { ...state, crm_due: false, force: false });
			return 'nothing_new';
		}

		const [contact, place] = await Promise.all([ghl.contact(access, state.contact_id), ghl.location(access)]);
		const timeZone = place.timezone || 'America/Denver';
		const stored = await routerStub(this.env).leadFor(state.location_id, contact.email, contact.phone);
		const lead = stored?.lead ?? null;
		const transcript = transcriptLines(messages.slice(-TRANSCRIPT_MESSAGES), timeZone);
		const when = adfDate(new Date(now), timeZone).slice(0, 16).replace('T', ' ');
		let summary = state.summary;
		if (writeSummary && !transcript.some(line => line.includes('] Customer ('))) {
			if (!crmSend && !emailSend) {
				await this.ctx.storage.put(STATE_KEY, { ...state, summarized_through: Math.max(last, now), failures: 0, crm_due: false, force: false });
				return 'nothing_new';
			}
		} else if (writeSummary) {
			summary = await summarize(this.env, dealer.name, lead, transcript);
			await ghl.setCustomField(access, state.contact_id, SUMMARY_FIELD, summary);
			await ghl.addNote(access, state.contact_id, `Rockstar AI conversation summary (${when})\n\n${summary}`);
			await this.ctx.storage.put(STATE_KEY, { ...state, summary, summarized_through: Math.max(last, now), failures: 0 });
		}
		const leadSource = lead?.provider || contact.source;
		if (emailSend) {
			const customer = `${contact.first} ${contact.last}`.trim() || 'Customer';
			const message = summaryEmail({
				dealer_name: dealer.name,
				location_id: state.location_id,
				contact_id: state.contact_id,
				customer,
				phone: contact.phone,
				email: contact.email,
				lead_source: leadSource,
				lead,
				summary,
				recent: transcript.slice(-RECENT_MESSAGES),
				when: localTime(now, timeZone)
			});
			await this.env.ADF_EMAIL.send({ to: managers, from: { email: dealer.address, name: 'Rockstar AI' }, subject: message.subject, html: message.html, text: message.text });
			const sentState: CrmState = {
				...state,
				summary,
				summarized_through: writeSummary ? Math.max(last, now) : state.summarized_through,
				emailed_through: Math.max(last, now),
				failures: 0
			};
			await this.ctx.storage.put(STATE_KEY, sentState);
			state = sentState;
			await ghl.addNote(access, state.contact_id, `Rockstar AI emailed this conversation summary to ${managers.join(', ')} on ${when}.`);
		}
		if (!crm || !crmSend) {
			await this.ctx.storage.put(STATE_KEY, { ...state, summary, summarized_through: Math.max(last, now), failures: 0, crm_due: false, force: false });
			return emailSend ? 'emailed' : 'summarized';
		}

		const comments = clip(
			[
				`Original lead source: ${leadSource || 'unknown'}`,
				`AI Summary: ${summary}`,
				lead?.comments ? `Original lead comments: ${lead.comments}` : '',
				transcript.length ? `Latest messages:\n${transcript.slice(-RECENT_MESSAGES).join('\n')}` : ''
			]
				.filter(Boolean)
				.join('\n\n'),
			MAX_COMMENTS_CHARS
		);
		const sequence = await this.deliverAdf({ state, dealer, contact, lead, crm, comments, timeZone, now });
		await this.ctx.storage.put(STATE_KEY, {
			...state,
			sequence,
			sent_through: Math.max(last, now),
			summary,
			summarized_through: writeSummary ? Math.max(last, now) : state.summarized_through,
			failures: 0,
			crm_due: false,
			force: false
		});
		await ghl.addNote(access, state.contact_id, `Rockstar AI sent this customer to ${dealer.name}'s CRM (${crm.email}) as ADF ${sequence > 1 ? `update ${sequence}` : 'new lead'} on ${when}.${writeSummary ? '' : `\n\n${summary}`}`);
		return 'sent';
	}
	/** Emails the dealer's CRM one ADF for this customer with the next sequence number, logs it, and returns that number. */
	private async deliverAdf(send: {
		state: CrmState;
		dealer: AdfDealer;
		contact: ghl.ContactRecord;
		lead: AdfLead | null;
		crm: CrmAddress;
		comments: string;
		timeZone: string;
		now: number;
	}): Promise<number> {
		const { state, dealer, contact, lead, crm } = send;
		const sequence = state.sequence + 1;
		const crmLead: CrmLead = {
			contact_id: state.contact_id,
			sequence,
			request_date: new Date(send.now),
			first_name: contact.first || lead?.first_name || '',
			last_name: contact.last || lead?.last_name || '',
			email: contact.email || lead?.email || '',
			phone: contact.phone || lead?.phone || '',
			street: contact.street || lead?.street || '',
			city: contact.city || lead?.city || '',
			state: contact.state || lead?.state || '',
			zip: contact.zip || lead?.zip || '',
			vehicle: lead?.vehicle ?? null,
			trade: lead?.trade ?? null,
			lead_source: lead?.provider || contact.source,
			dealer_name: dealer.name,
			vendor_code: dealer.crm_vendor_code,
			comments: send.comments
		};
		const name = `${crmLead.first_name} ${crmLead.last_name}`.trim() || 'Customer';
		await this.env.ADF_EMAIL.send({
			to: crm.email,
			from: { email: dealer.address, name: `${dealer.name} Leads` },
			subject: sequence > 1 ? `ADF lead update ${sequence}: ${name}` : `ADF lead: ${name}`,
			text: buildAdf(crmLead, send.timeZone)
		});
		await routerStub(this.env).recordCrmSend({
			location_id: state.location_id,
			contact_id: state.contact_id,
			address: dealer.address,
			customer: name,
			sequence,
			status: 'sent',
			detail: `to ${crm.email}${crm.source === 'custom_value' ? '' : ` (dealer row: ${crm.note})`}`
		});
		return sequence;
	}

	/**
	 * The first touch for a new lead (see firsttouch.ts), once per contact. Emails the customer through HighLevel when
	 * the contact has an email address that is not on Do Not Disturb, then sends the dealer's CRM an ADF update saying a
	 * first response went out, with the email's full text and time. Writes the text message to the contact's
	 * `first_touch_sms` field for the dealer's workflow to send inside its send window.
	 */
	async firstTouch(locationId: string, contactId: string): Promise<FirstTouchResult> {
		const state = (await this.state()) ?? fresh(locationId, contactId);
		if (state.first_touch_at) return { status: 'already_sent', at: new Date(state.first_touch_at).toISOString() };
		const dealer = await routerStub(this.env).dealerAt(locationId);
		if (!dealer) return { status: 'not_set_up' };
		const access = await this.env.DEALER_COACH.get(this.env.DEALER_COACH.idFromName(locationId)).leadWatchAccess();
		if (!access) return { status: 'not_set_up' };

		const now = Date.now();
		const [contact, place] = await Promise.all([ghl.contact(access, contactId), ghl.location(access)]);
		const timeZone = place.timezone || 'America/Chicago';
		const stored = (await routerStub(this.env).leadFor(locationId, contact.email, contact.phone))?.lead ?? null;
		const lead = firstTouchLead(stored, contact);
		const vehicle = vehicleName(lead);
		const [slots, rep, opener] = await Promise.all([
			vehicle && dealer.first_touch_calendar_id
				? ghl.freeSlots(access, dealer.first_touch_calendar_id, now, now + SLOT_WINDOW_MS, timeZone).catch(error => {
						console.error('adf first touch: calendar not read', locationId, error instanceof Error ? error.message : String(error));
						return [];
					})
				: Promise.resolve([]),
			contact.assigned_to ? ghl.user(access, contact.assigned_to).catch(() => null) : Promise.resolve(null),
			vehicle ? Promise.resolve('') : lead ? openerLine(this.env, dealer.name, lead) : Promise.resolve(BLANK_OPENER)
		]);
		const message = firstTouch({
			dealer_name: dealer.name,
			first_name: contact.first || lead?.first_name || '',
			rep_name: rep ? `${rep.first} ${rep.last}`.trim() : '',
			lead,
			slots,
			booking_url: dealer.booking_url,
			opener_line: opener,
			now,
			time_zone: timeZone
		});
		const phone = contact.phone || lead?.phone || '';
		if (phone) await ghl.setCustomField(access, contactId, SMS_FIELD, message.sms);

		const email = contact.email && !contact.email_blocked ? contact.email : '';
		if (email) await ghl.sendEmail(access, contactId, message.subject, message.html, [], rep?.email ?? '');
		const sentAt = Date.now();
		await this.ctx.storage.put(STATE_KEY, { ...state, first_touch_at: sentAt });
		const when = localTime(sentAt, timeZone);

		let crmNote = 'no CRM address is set for this dealer';
		const crm = email ? await crmAddress(access, dealer) : null;
		if (!email) crmNote = 'no email went out, so the CRM was not updated';
		else if (crm?.email) {
			const comments = clip(
				[
					'FIRST RESPONSE SENT TO CUSTOMER',
					`Emailed ${email} on ${when} by Rockstar AI for ${dealer.name}.`,
					`Subject: ${message.subject}`,
					`Email:\n${message.text}`,
					phone ? `Text to ${phone} (goes out in the dealership's texting hours):\n${message.sms}` : '',
					`Original lead source: ${lead?.provider || contact.source || 'unknown'}`,
					lead?.comments ? `Original lead comments: ${lead.comments}` : ''
				]
					.filter(Boolean)
					.join('\n\n'),
				MAX_COMMENTS_CHARS
			);
			const latest = (await this.state()) ?? { ...state, first_touch_at: sentAt };
			const sequence = await this.deliverAdf({ state: latest, dealer, contact, lead, crm, comments, timeZone, now: sentAt });
			await this.ctx.storage.put(STATE_KEY, { ...latest, sequence });
			crmNote = `sent to ${crm.email} as ADF ${sequence > 1 ? `update ${sequence}` : 'new lead'}`;
		}
		await ghl.addNote(
			access,
			contactId,
			[
				`Rockstar AI first touch (${when})`,
				email ? `Email sent: ${message.subject}` : 'No email sent (no address, or email Do Not Disturb).',
				phone ? `Text ready for the workflow: ${message.sms}` : 'No phone number, so no text.',
				`Dealer CRM: ${crmNote}.`
			].join('\n')
		);
		return { status: 'sent', email: Boolean(email), sms: Boolean(phone), times: message.times, crm: crmNote };
	}
}
