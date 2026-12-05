/**
 * The ADF lead router: one Durable Object for every dealer's lead address.
 *
 * It holds the dealer list (which address belongs to which HighLevel sub-account and webhook), a log of every lead
 * email, and the parsed lead itself so the dealer CRM sender can use the original vehicle, trade and source later.
 * Each lead is parsed, checked against the same skip rules the AWS intake used, de-duplicated, and posted to the
 * dealer's HighLevel webhook in the payload shape the dealers' intake workflows already read. A post that fails is
 * retried on a back-off schedule, and Mat gets an email when a lead cannot be read or delivered, and when an address
 * that normally gets leads has gone quiet.
 */
import { DurableObject } from 'cloudflare:workers';
import { notifyMat } from '../coachdemo';
import { phoneKey } from '../coach/ghl';
import type { Env } from '../types';
import { findAdf } from './mail';
import { parseAdf } from './parse';
import { webhookPayload } from './payload';
import type { AdfDealer, AdfLead, InboundEmail, LeadLogRow, LeadStatus } from './types';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** Wait before each retry of a webhook post that failed. After the last one the lead is marked failed and Mat is told. */
const RETRY_DELAYS_MS = [MINUTE_MS, 5 * MINUTE_MS, 15 * MINUTE_MS, HOUR_MS, 3 * HOUR_MS];
/** How often the alarm looks for addresses that have gone quiet when no retry is due sooner. */
const QUIET_CHECK_MS = HOUR_MS;
const KEEP_DAYS = 180;
const MAX_LOG_ROWS = 500;
const WEBHOOK_TIMEOUT_MS = 15_000;

/** The AWS intake's skip rules, kept so a dealer sees the same leads after it moves here. */
const BLOCKED_IN_BODY = ['fchabot88@hotmail.com'];
const SKIPPED_SUBJECT_TEXT = 'Phone';

export interface StoredLead {
	lead: AdfLead;
	received_at: number;
}

type LeadRow = {
	id: string;
	received_at: number;
	address: string;
	sender: string;
	subject: string;
	status: LeadStatus;
	reason: string;
	customer: string;
	provider: string;
	attempts: number;
	payload: string;
};

const escape = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const customerOf = (lead: AdfLead): string => {
	const name = `${lead.first_name} ${lead.last_name}`.trim() || 'No name';
	const reach = [lead.phone, lead.email].filter(Boolean).join(', ');
	return reach ? `${name} (${reach})` : name;
};

async function sha256(text: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const toLogRow = (row: LeadRow): LeadLogRow => ({
	id: row.id,
	received_at: new Date(row.received_at).toISOString(),
	address: row.address,
	sender: row.sender,
	subject: row.subject,
	status: row.status,
	reason: row.reason,
	customer: row.customer,
	provider: row.provider,
	attempts: row.attempts
});

const LOG_COLUMNS = 'id, received_at, address, sender, subject, status, reason, customer, provider, attempts, payload';

export class AdfRouter extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.blockConcurrencyWhile(async () => {
			ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS dealers (address TEXT PRIMARY KEY, location_id TEXT NOT NULL, config TEXT NOT NULL)`);
			ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS leads (
				id TEXT PRIMARY KEY,
				hash TEXT NOT NULL UNIQUE,
				received_at INTEGER NOT NULL,
				address TEXT NOT NULL,
				location_id TEXT NOT NULL,
				sender TEXT NOT NULL,
				subject TEXT NOT NULL,
				status TEXT NOT NULL,
				reason TEXT NOT NULL,
				customer TEXT NOT NULL,
				provider TEXT NOT NULL,
				attempts INTEGER NOT NULL,
				next_at INTEGER,
				email TEXT NOT NULL,
				phone TEXT NOT NULL,
				lead TEXT,
				payload TEXT NOT NULL
			)`);
			ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS leads_address ON leads (address, received_at)');
			ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS leads_contact ON leads (location_id, email, phone)');
			ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS leads_due ON leads (status, next_at)');
			ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS quiet_alerts (address TEXT PRIMARY KEY, alerted_at INTEGER NOT NULL)');
		});
	}

	async dealers(): Promise<AdfDealer[]> {
		return this.ctx.storage.sql
			.exec<{ config: string }>('SELECT config FROM dealers ORDER BY address')
			.toArray()
			.map(row => JSON.parse(row.config) as AdfDealer);
	}

	async saveDealer(dealer: AdfDealer): Promise<AdfDealer> {
		this.ctx.storage.sql.exec('INSERT OR REPLACE INTO dealers (address, location_id, config) VALUES (?, ?, ?)', dealer.address, dealer.location_id, JSON.stringify(dealer));
		await this.schedule();
		return dealer;
	}

	/** The dealer one of an email's recipients belongs to. */
	async dealerFor(recipients: string[]): Promise<AdfDealer | null> {
		const all = await this.dealers();
		return all.find(d => recipients.includes(d.address)) ?? null;
	}

	/** The dealer whose HighLevel sub-account this is, for the CRM sender. */
	async dealerAt(locationId: string): Promise<AdfDealer | null> {
		const row = this.ctx.storage.sql.exec<{ config: string }>('SELECT config FROM dealers WHERE location_id = ? LIMIT 1', locationId).toArray()[0];
		return row ? (JSON.parse(row.config) as AdfDealer) : null;
	}

	/** The newest delivered lead for a customer of a sub-account, matched by email or phone. */
	async leadFor(locationId: string, email: string, phone: string): Promise<StoredLead | null> {
		const mail = email.trim().toLowerCase();
		const digits = phoneKey(phone);
		if (!mail && !digits) return null;
		const row = this.ctx.storage.sql
			.exec<{ lead: string; received_at: number }>(
				`SELECT lead, received_at FROM leads
				 WHERE location_id = ? AND status = 'forwarded' AND lead IS NOT NULL AND ((? != '' AND email = ?) OR (? != '' AND phone = ?))
				 ORDER BY received_at DESC LIMIT 1`,
				locationId,
				mail,
				mail,
				digits,
				digits
			)
			.toArray()[0];
		return row ? { lead: JSON.parse(row.lead) as AdfLead, received_at: row.received_at } : null;
	}

	async log(address: string, limit: number): Promise<LeadLogRow[]> {
		const count = Math.min(MAX_LOG_ROWS, Math.max(1, limit));
		const rows = address
			? this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE address = ? ORDER BY received_at DESC LIMIT ?`, address, count)
			: this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads ORDER BY received_at DESC LIMIT ?`, count);
		return rows.toArray().map(toLogRow);
	}

	/** Reads, logs and delivers one lead email sent to a dealer this router handles. */
	async receive(email: InboundEmail, dealer: AdfDealer): Promise<LeadLogRow> {
		const now = Date.now();
		const xml = findAdf(email);
		const base = {
			id: crypto.randomUUID(),
			received_at: now,
			address: dealer.address,
			sender: email.from.slice(0, 300),
			subject: email.subject.slice(0, 300),
			attempts: 0
		};
		const hash = await sha256(`${dealer.address}\n${xml ?? `${email.subject}\n${email.text}\n${email.html}`}`);
		const seen = this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE hash = ?`, hash).toArray()[0];
		if (seen) return { ...toLogRow(seen), status: 'skipped', reason: 'duplicate of a lead already received' };

		const record = (status: LeadStatus, reason: string, extra: { customer?: string; provider?: string; lead?: AdfLead; payload?: object; next_at?: number | null } = {}): LeadRow => {
			const row: LeadRow = {
				...base,
				status,
				reason,
				customer: extra.customer ?? '',
				provider: extra.provider ?? '',
				payload: JSON.stringify(extra.payload ?? {})
			};
			this.ctx.storage.sql.exec(
				`INSERT INTO leads (id, hash, received_at, address, location_id, sender, subject, status, reason, customer, provider, attempts, next_at, email, phone, lead, payload)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
				row.id,
				hash,
				row.received_at,
				row.address,
				dealer.location_id,
				row.sender,
				row.subject,
				row.status,
				row.reason,
				row.customer,
				row.provider,
				row.attempts,
				extra.next_at ?? null,
				extra.lead?.email.toLowerCase() ?? '',
				extra.lead ? phoneKey(extra.lead.phone) : '',
				extra.lead ? JSON.stringify(extra.lead) : null,
				row.payload
			);
			return row;
		};

		if (!xml) {
			const row = record('failed', 'no ADF document found in the email');
			await this.alert(`Lead email at ${dealer.name} had no ADF in it`, `<p>An email to <b>${escape(dealer.address)}</b> from ${escape(email.from)} (subject "${escape(email.subject)}") had no ADF document, so nothing went to HighLevel. Open the lead log to see it.</p>`);
			return toLogRow(row);
		}
		const blocked = BLOCKED_IN_BODY.find(b => xml.toLowerCase().includes(b));
		if (blocked) return toLogRow(record('skipped', `blocked sender ${blocked}`));
		if (email.subject.includes(SKIPPED_SUBJECT_TEXT)) return toLogRow(record('skipped', `subject contains "${SKIPPED_SUBJECT_TEXT}"`));

		let lead: AdfLead;
		try {
			lead = parseAdf(xml);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			const row = record('failed', `ADF could not be read: ${reason}`.slice(0, 300));
			await this.alert(`Lead at ${dealer.name} could not be read`, `<p>An ADF lead to <b>${escape(dealer.address)}</b> from ${escape(email.from)} could not be read (${escape(reason)}), so nothing went to HighLevel.</p>`);
			return toLogRow(row);
		}
		const row = record('pending', 'waiting to post', { customer: customerOf(lead), provider: lead.provider, lead, payload: webhookPayload(lead, email.from), next_at: now });
		this.ctx.storage.sql.exec('DELETE FROM quiet_alerts WHERE address = ?', dealer.address);
		return toLogRow(await this.deliver(row, dealer));
	}

	/** Posts a pending lead to the dealer's webhook, then records the outcome and when to try again. */
	private async deliver(row: LeadRow, dealer: AdfDealer): Promise<LeadRow> {
		const attempts = row.attempts + 1;
		let problem = '';
		try {
			const response = await fetch(dealer.webhook, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: row.payload,
				signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS)
			});
			if (!response.ok) problem = `HighLevel answered ${response.status}: ${(await response.text()).slice(0, 200)}`;
		} catch (error) {
			problem = error instanceof Error ? error.message : String(error);
		}
		const delay = RETRY_DELAYS_MS[attempts - 1];
		const status: LeadStatus = !problem ? 'forwarded' : delay === undefined ? 'failed' : 'pending';
		const reason = !problem ? '' : status === 'failed' ? `gave up after ${attempts} tries: ${problem}` : `try ${attempts} failed: ${problem}`;
		const nextAt = status === 'pending' && delay !== undefined ? Date.now() + delay : null;
		this.ctx.storage.sql.exec('UPDATE leads SET status = ?, reason = ?, attempts = ?, next_at = ? WHERE id = ?', status, reason.slice(0, 500), attempts, nextAt, row.id);
		if (status === 'failed') {
			await this.alert(
				`Lead for ${dealer.name} did not reach HighLevel`,
				`<p>The lead from <b>${escape(row.customer)}</b> (${escape(row.provider)}) to ${escape(dealer.address)} could not be posted to the dealer's HighLevel webhook after ${attempts} tries.</p><p>Last error: ${escape(problem)}</p>`
			);
		}
		await this.schedule();
		return { ...row, status, reason, attempts };
	}

	/** Sets the alarm for the next retry that is due, or the next quiet check, whichever is sooner. */
	private async schedule(): Promise<void> {
		const next = this.ctx.storage.sql.exec<{ due: number | null }>("SELECT MIN(next_at) AS due FROM leads WHERE status = 'pending'").toArray()[0]?.due ?? null;
		const quietCheck = Date.now() + QUIET_CHECK_MS;
		const at = next === null ? quietCheck : Math.min(next, quietCheck);
		const current = await this.ctx.storage.getAlarm();
		if (current === null || current > at) await this.ctx.storage.setAlarm(at);
	}

	async alarm(): Promise<void> {
		const now = Date.now();
		const dealers = await this.dealers();
		const due = this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE status = 'pending' AND next_at <= ?`, now).toArray();
		for (const row of due) {
			const dealer = dealers.find(d => d.address === row.address);
			if (dealer) await this.deliver(row, dealer);
			else this.ctx.storage.sql.exec("UPDATE leads SET status = 'failed', reason = 'dealer was removed', next_at = NULL WHERE id = ?", row.id);
		}
		await this.checkQuiet(dealers, now);
		this.ctx.storage.sql.exec('DELETE FROM leads WHERE received_at < ?', now - KEEP_DAYS * DAY_MS);
		await this.ctx.storage.deleteAlarm();
		await this.schedule();
	}

	/** One email per quiet spell for each address this router handles that has had no lead for its quiet_hours. */
	private async checkQuiet(dealers: AdfDealer[], now: number): Promise<void> {
		for (const dealer of dealers) {
			if (dealer.handler !== 'cloudflare' || dealer.quiet_hours <= 0) continue;
			const last = this.ctx.storage.sql.exec<{ at: number | null }>('SELECT MAX(received_at) AS at FROM leads WHERE address = ?', dealer.address).toArray()[0]?.at ?? null;
			if (last === null || now - last < dealer.quiet_hours * HOUR_MS) continue;
			if (this.ctx.storage.sql.exec('SELECT 1 FROM quiet_alerts WHERE address = ?', dealer.address).toArray().length > 0) continue;
			this.ctx.storage.sql.exec('INSERT INTO quiet_alerts (address, alerted_at) VALUES (?, ?)', dealer.address, now);
			const hours = Math.round((now - last) / HOUR_MS);
			await this.alert(
				`No leads for ${dealer.name} in ${hours} hours`,
				`<p>${escape(dealer.address)} has not received a lead email since ${new Date(last).toISOString().replace('T', ' ').slice(0, 16)} UTC. That is longer than its usual ${dealer.quiet_hours} hours, so a provider may have stopped sending.</p>`
			);
		}
	}

	private async alert(subject: string, body: string): Promise<void> {
		try {
			await notifyMat(this.env, `ADF leads: ${subject}`, `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">${body}</div>`);
		} catch (error) {
			console.error('adf: alert email failed', subject, error);
		}
	}
}
