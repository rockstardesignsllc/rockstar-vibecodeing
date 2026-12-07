/**
 * Sends a dealer's own CRM (ProMax at McCloskey) an ADF lead for a customer once the conversation has been quiet for
 * 15 minutes, and an update every time the customer re-engages and the conversation goes quiet again.
 *
 * One CrmSync Durable Object per HighLevel contact. The dealer's workflows ping it when a conversation is complete (the
 * customer said goodbye, the chat was handed to a salesperson, or an appointment was booked); each ping pushes the
 * alarm 15 minutes out. The CRM address is the sub-account's "ADF/XML Dealer CRM Email Outbound" custom value, so the
 * dealer can change it in HighLevel, or the dealer row's `crm_email` when that value can't be read. When the alarm fires it reads the real conversation
 * from HighLevel, so messages that never pinged (the AI's own replies, a salesperson's texts) still hold the send back
 * until 15 minutes after the last message of either side. The ADF carries the original lead (vehicle, trade, source)
 * when this router received it, the contact as HighLevel has it now, a fresh AI summary of the whole conversation and
 * the latest messages. Later sends reuse the same `id` with a higher `sequence`, which ADF CRMs read as an update.
 */
import { DurableObject } from 'cloudflare:workers';
import { anthropicClient } from '../anthropic';
import { notifyMat } from '../coachdemo';
import * as ghl from '../coach/ghl';
import type { Env } from '../types';
import { adfDate, buildAdf, type CrmLead } from './build';
import { routerStub } from './stubs';
import type { AdfDealer, AdfLead } from './types';

const MINUTE_MS = 60 * 1000;
/** Quiet time after the last message before the CRM gets the lead. */
export const QUIET_MS = 15 * MINUTE_MS;
const RETRY_MS = 10 * MINUTE_MS;
const MAX_FAILURES = 3;
const TRANSCRIPT_MESSAGES = 60;
const RECENT_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 600;
const MAX_COMMENTS_CHARS = 4000;
const STATE_KEY = 'state';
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

interface CrmState {
	location_id: string;
	contact_id: string;
	/** How many times the CRM has been sent this customer. The next send uses sequence + 1. */
	sequence: number;
	/** The time of the newest message the last send covered. A send only goes out when there is something newer. */
	sent_through: number;
	failures: number;
	/** Set by an admin "send now": skips the quiet wait and the nothing-new check once. */
	force: boolean;
}

export type CrmSendOutcome = 'sent' | 'waiting' | 'nothing_new' | 'no_crm' | 'not_set_up';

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
	private async state(): Promise<CrmState | undefined> {
		return this.ctx.storage.get<CrmState>(STATE_KEY);
	}

	/** Starts or restarts the 15 minute wait. `force` sends at the next alarm whatever the conversation looks like. */
	async ping(locationId: string, contactId: string, force = false): Promise<{ send_after: string }> {
		const current = await this.state();
		const next: CrmState = current
			? { ...current, failures: 0, force: current.force || force }
			: { location_id: locationId, contact_id: contactId, sequence: 0, sent_through: 0, failures: 0, force };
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
			const failures = state.failures + 1;
			const reason = error instanceof Error ? error.message : String(error);
			console.error('adf crm send failed', state.location_id, state.contact_id, failures, reason);
			if (failures < MAX_FAILURES) {
				await this.ctx.storage.put(STATE_KEY, { ...state, failures });
				await this.ctx.storage.setAlarm(Date.now() + RETRY_MS);
				return;
			}
			await this.ctx.storage.put(STATE_KEY, { ...state, failures: 0, force: false });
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
				'ADF leads: a CRM update did not send',
				`<div style="font-family:Arial,sans-serif;font-size:15px;color:#111"><p>The ADF update for HighLevel contact ${state.contact_id} (sub-account ${state.location_id}) could not be sent to the dealer's CRM after ${failures} tries.</p><p>Last error: ${reason.replace(/</g, '&lt;')}</p></div>`
			);
		}
	}

	private async send(state: CrmState): Promise<CrmSendOutcome> {
		const dealer: AdfDealer | null = await routerStub(this.env).dealerAt(state.location_id);
		if (!dealer) return 'no_crm';
		const access = await this.env.DEALER_COACH.get(this.env.DEALER_COACH.idFromName(state.location_id)).leadWatchAccess();
		const crm = await crmAddress(access, dealer);
		if (!crm.email) return 'no_crm';
		if (!access) throw new Error('this dealership has no Call Coach setup, so there is no HighLevel token to read the conversation with');

		const messages = (await ghl.contactMessages(access, state.contact_id)).filter(ghl.isConversationMessage);
		const last = messages.at(-1)?.at ?? 0;
		const now = Date.now();
		if (!state.force && last && now - last < QUIET_MS) {
			await this.ctx.storage.setAlarm(last + QUIET_MS);
			return 'waiting';
		}
		if (!state.force && state.sequence > 0 && last <= state.sent_through) return 'nothing_new';

		const [contact, place] = await Promise.all([ghl.contact(access, state.contact_id), ghl.location(access)]);
		const timeZone = place.timezone || 'America/Denver';
		const stored = await routerStub(this.env).leadFor(state.location_id, contact.email, contact.phone);
		const lead = stored?.lead ?? null;
		const transcript = transcriptLines(messages.slice(-TRANSCRIPT_MESSAGES), timeZone);
		const summary = await summarize(this.env, dealer.name, lead, transcript);
		const sequence = state.sequence + 1;
		const comments = clip(
			[
				`AI Summary: ${summary}`,
				lead?.comments ? `Original lead comments: ${lead.comments}` : '',
				transcript.length ? `Latest messages:\n${transcript.slice(-RECENT_MESSAGES).join('\n')}` : ''
			]
				.filter(Boolean)
				.join('\n\n'),
			MAX_COMMENTS_CHARS
		);
		const crmLead: CrmLead = {
			contact_id: state.contact_id,
			sequence,
			request_date: new Date(now),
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
			comments
		};
		const name = `${crmLead.first_name} ${crmLead.last_name}`.trim() || 'Customer';
		await this.env.ADF_EMAIL.send({
			to: crm.email,
			from: { email: dealer.address, name: `${dealer.name} Leads` },
			subject: sequence > 1 ? `ADF lead update ${sequence}: ${name}` : `ADF lead: ${name}`,
			text: buildAdf(crmLead, timeZone)
		});
		await this.ctx.storage.put(STATE_KEY, { ...state, sequence, sent_through: Math.max(last, now), failures: 0, force: false });
		await routerStub(this.env).recordCrmSend({
			location_id: state.location_id,
			contact_id: state.contact_id,
			address: dealer.address,
			customer: name,
			sequence,
			status: 'sent',
			detail: `to ${crm.email}${crm.source === 'custom_value' ? '' : ` (dealer row: ${crm.note})`}`
		});
		await ghl.addNote(
			access,
			state.contact_id,
			`Rockstar AI sent this customer to ${dealer.name}'s CRM (${crm.email}) as ADF ${sequence > 1 ? `update ${sequence}` : 'new lead'} on ${adfDate(new Date(now), timeZone).slice(0, 16).replace('T', ' ')}.\n\n${summary}`
		);
		return 'sent';
	}
}
