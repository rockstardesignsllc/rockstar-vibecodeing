/**
 * The ADF lead router: one Durable Object for every dealer's lead address.
 *
 * It holds the dealer list (which address belongs to which HighLevel sub-account and webhook), a log of every lead
 * email, and the parsed lead itself so the dealer CRM sender can use the original vehicle, trade and source later.
 * Each lead for a dealer handled here is parsed, checked against the same skip rules the AWS intake used,
 * de-duplicated, and posted to the dealer's HighLevel webhook in the payload shape the dealers' intake workflows
 * already read. A post that fails is retried on a back-off schedule, and Mat gets an email when a lead cannot be read
 * or delivered, and when an address that normally gets leads has gone quiet. Lead emails relayed to the old AWS
 * intake, and those for paused dealers, are logged too, so the lead dashboard shows every dealer.
 */
import { DurableObject } from 'cloudflare:workers';
import { notifyMat } from '../coachdemo';
import { phoneKey } from '../coach/ghl';
import type { Env } from '../types';
import { findAdf } from './mail';
import { parseAdf } from './parse';
import { openerLine } from './opener';
import { webhookPayload } from './payload';
import { customerOf, leadAddressOf, skipReason } from './rules';
import { providerName } from './sources';
import { bodyText, parseTextLead, textLead } from './text';
import { fillFromVins } from './vindecode';
import {
	LEAD_STATUSES,
	type AdfDealer,
	type AdfLead,
	type CrmSendRow,
	type CrmSendStatus,
	type DealerStats,
	type InboundEmail,
	type LeadDetail,
	type LeadLogRow,
	type LeadPage,
	type LeadQuery,
	type LeadStats,
	type LeadStatus,
	type StatusCounts,
	type StoredEmail,
	type WatchList
} from './types';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** Wait before each retry of a webhook post that failed. After the last one the lead is marked failed and Mat is told. */
const RETRY_DELAYS_MS = [MINUTE_MS, 5 * MINUTE_MS, 15 * MINUTE_MS, HOUR_MS, 3 * HOUR_MS];
/** How often the alarm looks for addresses that have gone quiet when no retry is due sooner. */
const QUIET_CHECK_MS = HOUR_MS;
/** A retry this far past due means the router's alarm did not run, so the health check sends it instead. */
const OVERDUE_MS = 5 * MINUTE_MS;
/** SendGrid retries a failed relay on its own; a relay still failed after this long needs a person. */
const RELAY_STUCK_MS = 30 * MINUTE_MS;
/** No lead email to any address for this long means the inbound path (SendGrid Inbound Parse to this Worker) is likely broken. */
const INTAKE_SILENT_MS = 8 * HOUR_MS;
const INTAKE_SILENT_SETTING = 'intake_silent_alerted_for';
const KEEP_DAYS = 180;
const MAX_LOG_ROWS = 500;
/**
 * HighLevel can take longer than 15 seconds to answer a workflow webhook while it still creates the contact, so a
 * short wait posted the same lead again (12/05: tries 2 and 3 of a lead that had already landed on try 1).
 */
const WEBHOOK_TIMEOUT_MS = 60_000;
const WATCH_FAILED_DAYS = 7;
const WATCH_UNKNOWN_DAYS = 30;
const WATCH_ROWS = 50;
const TOP_PROVIDERS = 25;
const DASHBOARD_KEY_SETTING = 'dashboard_key';
const IGNORED_SETTING = 'ignored_addresses';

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

type DetailRow = LeadRow & { lead: string | null; xml: string | null; raw: string | null };

/** Everything one new row of the lead log holds. */
interface LeadInsert {
	hash: string;
	address: string;
	location_id: string;
	sender: string;
	subject: string;
	status: LeadStatus;
	reason: string;
	lead: AdfLead | null;
	provider: string;
	payload: object;
	next_at: number | null;
	xml: string | null;
	raw: StoredEmail;
}

/** What a lead email that is not parsed here (relayed or paused) can still tell the log. */
interface LightRead {
	xml: string | null;
	lead: AdfLead | null;
}

const escape = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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

/** Dealer rows saved before `paused`, the first-touch settings or summary emails existed read as not paused, with neither. */
const readConfig = (config: string): AdfDealer =>
	({ paused: false, first_touch_calendar_id: '', booking_url: '', summary_emails: [], ...(JSON.parse(config) as Partial<AdfDealer>) }) as AdfDealer;

const emptyCounts = (): StatusCounts => ({ forwarded: 0, relayed: 0, pending: 0, failed: 0, skipped: 0 });

const isStatus = (value: string): value is LeadStatus => (LEAD_STATUSES as readonly string[]).includes(value);

const iso = (at: number | null): string => (at === null ? '' : new Date(at).toISOString());

const LOG_COLUMNS = 'id, received_at, address, sender, subject, status, reason, customer, provider, attempts, payload';

const KEEP_BODY_CHARS = 20000;
const KEEP_ATTACHMENTS = 5;
const KEEP_ATTACHMENT_CHARS = 5000;
/** How emails without ADF were kept before whole emails were: one text block with these section markers. */
const LEGACY_SAMPLE = '[No ADF document was found in this email]';
const LEGACY_SECTION = /--- (attachment \d+|text body|html body) ---\n([\s\S]*?)(?=\n--- (?:attachment \d+|text body|html body) ---\n|$)/g;

/** The email as it is kept with its lead, so anyone can see exactly what the provider sent. */
const storedEmail = (email: InboundEmail): StoredEmail => ({
	from: email.from,
	subject: email.subject,
	text: email.text.slice(0, KEEP_BODY_CHARS),
	html: email.html.slice(0, KEEP_BODY_CHARS),
	attachments: email.attachments.slice(0, KEEP_ATTACHMENTS).map(a => a.slice(0, KEEP_ATTACHMENT_CHARS))
});

/** The kept email of a row, including rows logged before whole emails were kept, whose sample sits in `xml`. */
function rowEmail(row: DetailRow): StoredEmail | null {
	if (row.raw) return JSON.parse(row.raw) as StoredEmail;
	if (!row.xml?.startsWith(LEGACY_SAMPLE)) return null;
	const email: StoredEmail = { from: row.sender, subject: row.subject, text: '', html: '', attachments: [] };
	for (const [, section, body] of row.xml.matchAll(LEGACY_SECTION)) {
		if (section === 'text body') email.text = body ?? '';
		else if (section === 'html body') email.html = body ?? '';
		else email.attachments.push(body ?? '');
	}
	return email;
}

/** The ADF document of a row, leaving out the no-ADF sample older rows kept in the same column. */
const rowXml = (row: DetailRow): string => (row.xml && !row.xml.startsWith(LEGACY_SAMPLE) ? row.xml : '');

/** The lead in an email: its ADF when it has one, otherwise a plain-text lead email such as CARFAX sends. */
function readLead(email: InboundEmail): LightRead {
	const xml = findAdf(email);
	if (!xml) return { xml: null, lead: textLead(email) };
	try {
		return { xml, lead: parseAdf(xml) };
	} catch {
		return { xml, lead: null };
	}
}


export class AdfRouter extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.blockConcurrencyWhile(async () => {
			const sql = ctx.storage.sql;
			sql.exec(`CREATE TABLE IF NOT EXISTS dealers (address TEXT PRIMARY KEY, location_id TEXT NOT NULL, config TEXT NOT NULL)`);
			sql.exec(`CREATE TABLE IF NOT EXISTS leads (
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
			const columns = sql.exec<{ name: string }>('PRAGMA table_info(leads)').toArray().map(c => c.name);
			if (!columns.includes('xml')) sql.exec('ALTER TABLE leads ADD COLUMN xml TEXT');
			if (!columns.includes('raw')) sql.exec('ALTER TABLE leads ADD COLUMN raw TEXT');
			sql.exec('CREATE INDEX IF NOT EXISTS leads_address ON leads (address, received_at)');
			sql.exec('CREATE INDEX IF NOT EXISTS leads_contact ON leads (location_id, email, phone)');
			sql.exec('CREATE INDEX IF NOT EXISTS leads_due ON leads (status, next_at)');
			sql.exec('CREATE INDEX IF NOT EXISTS leads_received ON leads (received_at)');
			sql.exec('CREATE TABLE IF NOT EXISTS quiet_alerts (address TEXT PRIMARY KEY, alerted_at INTEGER NOT NULL)');
			sql.exec('CREATE TABLE IF NOT EXISTS health_alerts (id TEXT PRIMARY KEY, alerted_at INTEGER NOT NULL)');
			sql.exec(`CREATE TABLE IF NOT EXISTS crm_sends (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				at INTEGER NOT NULL,
				location_id TEXT NOT NULL,
				contact_id TEXT NOT NULL,
				address TEXT NOT NULL,
				customer TEXT NOT NULL,
				sequence INTEGER NOT NULL,
				status TEXT NOT NULL,
				detail TEXT NOT NULL
			)`);
			sql.exec('CREATE INDEX IF NOT EXISTS crm_sends_at ON crm_sends (at)');
			sql.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
		});
	}

	async dealers(): Promise<AdfDealer[]> {
		return this.ctx.storage.sql
			.exec<{ config: string }>('SELECT config FROM dealers ORDER BY address')
			.toArray()
			.map(row => readConfig(row.config));
	}

	private dealerRow(address: string): AdfDealer | null {
		const row = this.ctx.storage.sql.exec<{ config: string }>('SELECT config FROM dealers WHERE address = ?', address).toArray()[0];
		return row ? readConfig(row.config) : null;
	}

	/**
	 * Adds or updates a dealer. `previous` is the address it had before, when the address itself is being changed; the
	 * leads already logged keep the old address. Returns a problem instead when the new address belongs to another dealer.
	 */
	async saveDealer(dealer: AdfDealer, previous = ''): Promise<AdfDealer | string> {
		const renamed = previous && previous !== dealer.address;
		if (renamed && this.dealerRow(dealer.address)) return `${dealer.address} already belongs to another dealer`;
		if (renamed) {
			this.ctx.storage.sql.exec('DELETE FROM dealers WHERE address = ?', previous);
			this.ctx.storage.sql.exec('DELETE FROM quiet_alerts WHERE address = ?', previous);
		}
		this.ctx.storage.sql.exec('INSERT OR REPLACE INTO dealers (address, location_id, config) VALUES (?, ?, ?)', dealer.address, dealer.location_id, JSON.stringify(dealer));
		if (dealer.webhook) {
			this.ctx.storage.sql.exec(
				"UPDATE leads SET next_at = ?, reason = 'dealer connected, waiting to post' WHERE address = ? AND status = 'pending' AND next_at IS NULL",
				Date.now(),
				dealer.address
			);
		}
		await this.schedule();
		return dealer;
	}

	/**
	 * Makes the lead address for a newly enrolled dealer, before its HighLevel sub-account exists. The first free one
	 * of `<name>`, `<name><city>`, `<name>2`, `<name>3`… @leads.rockstarcrm.app is taken. Leads to it are read and held
	 * until the dealer is connected (location id and webhook saved), then posted.
	 */
	async claimAddress(name: string, cityName: string, dealerName: string, crmEmail: string): Promise<AdfDealer> {
		const candidates = [name, `${name}${cityName}`, ...Array.from({ length: 20 }, (_, i) => `${name}${i + 2}`)];
		const ignored = new Set(this.ignored());
		const free = candidates.map(c => `${c}@leads.rockstarcrm.app`).find(address => !this.dealerRow(address) && !ignored.has(address));
		const address = free ?? `${name}${Date.now().toString(36)}@leads.rockstarcrm.app`;
		const dealer: AdfDealer = {
			address,
			name: dealerName,
			location_id: '',
			webhook: '',
			handler: 'cloudflare',
			crm_email: crmEmail,
			crm_vendor_code: '',
			summary_emails: [],
			quiet_hours: 0,
			paused: false,
			first_touch_calendar_id: '',
			booking_url: ''
		};
		this.ctx.storage.sql.exec('INSERT INTO dealers (address, location_id, config) VALUES (?, ?, ?)', address, '', JSON.stringify(dealer));
		return dealer;
	}

	async dealerAddress(address: string): Promise<AdfDealer | null> {
		return this.dealerRow(address);
	}

	async setPaused(address: string, paused: boolean): Promise<AdfDealer | null> {
		const dealer = this.dealerRow(address);
		if (!dealer) return null;
		const next = { ...dealer, paused };
		this.ctx.storage.sql.exec('UPDATE dealers SET config = ? WHERE address = ?', JSON.stringify(next), address);
		return next;
	}

	/** Removes a dealer. Only a paused dealer can be removed, so an address that still takes leads is never dropped by mistake. */
	async deleteDealer(address: string): Promise<'deleted' | 'not_found' | 'not_paused'> {
		const dealer = this.dealerRow(address);
		if (!dealer) return 'not_found';
		if (!dealer.paused) return 'not_paused';
		this.ctx.storage.sql.exec('DELETE FROM dealers WHERE address = ?', address);
		this.ctx.storage.sql.exec('DELETE FROM quiet_alerts WHERE address = ?', address);
		return 'deleted';
	}

	/** The dealer one of an email's recipients belongs to. */
	async dealerFor(recipients: string[]): Promise<AdfDealer | null> {
		const all = await this.dealers();
		return all.find(d => recipients.includes(d.address)) ?? null;
	}

	/** The dealer whose HighLevel sub-account this is, for the CRM sender. */
	async dealerAt(locationId: string): Promise<AdfDealer | null> {
		const row = this.ctx.storage.sql.exec<{ config: string }>('SELECT config FROM dealers WHERE location_id = ? LIMIT 1', locationId).toArray()[0];
		return row ? readConfig(row.config) : null;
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
		const page = await this.queryLeads({ address, status: '', from: 0, to: Number.MAX_SAFE_INTEGER, search: '', offset: 0, limit });
		return page.leads;
	}

	/** One page of the lead log, newest first, with the number of leads that match. */
	async queryLeads(query: LeadQuery): Promise<LeadPage> {
		const where = ['received_at >= ?', 'received_at < ?'];
		const params: SqlStorageValue[] = [query.from, query.to];
		if (query.address) {
			where.push('address = ?');
			params.push(query.address);
		}
		if (query.status) {
			where.push('status = ?');
			params.push(query.status);
		}
		const search = query.search.trim().toLowerCase();
		if (search) {
			where.push("(LOWER(customer) LIKE ? ESCAPE '\\' OR LOWER(provider) LIKE ? ESCAPE '\\' OR LOWER(sender) LIKE ? ESCAPE '\\' OR LOWER(subject) LIKE ? ESCAPE '\\')");
			const like = `%${search.replace(/[\\%_]/g, c => `\\${c}`)}%`;
			params.push(like, like, like, like);
		}
		const clause = where.join(' AND ');
		const total = this.ctx.storage.sql.exec<{ total: number }>(`SELECT COUNT(*) AS total FROM leads WHERE ${clause}`, ...params).toArray()[0]?.total ?? 0;
		const limit = Math.min(MAX_LOG_ROWS, Math.max(1, Math.floor(query.limit)));
		const offset = Math.max(0, Math.floor(query.offset));
		const leads = this.ctx.storage.sql
			.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE ${clause} ORDER BY received_at DESC LIMIT ? OFFSET ?`, ...params, limit, offset)
			.toArray()
			.map(toLogRow);
		return { leads, total };
	}

	async leadDetail(id: string): Promise<LeadDetail | null> {
		const row = this.ctx.storage.sql.exec<DetailRow>(`SELECT ${LOG_COLUMNS}, lead, xml, raw FROM leads WHERE id = ?`, id).toArray()[0];
		if (!row) return null;
		return {
			...toLogRow(row),
			lead: row.lead ? (JSON.parse(row.lead) as AdfLead) : null,
			payload: JSON.parse(row.payload) as object,
			xml: rowXml(row),
			email: rowEmail(row)
		};
	}

	/**
	 * Posts a failed lead to its dealer's webhook again, starting a fresh round of retries. A lead email that was not
	 * read when it arrived (failed, or relayed to the old intake, which drops emails without ADF) is read again from the
	 * kept email first, so a format the parser has since learned can still reach HighLevel.
	 */
	async retry(id: string): Promise<LeadLogRow | string> {
		const row = this.ctx.storage.sql.exec<DetailRow>(`SELECT ${LOG_COLUMNS}, lead, xml, raw FROM leads WHERE id = ?`, id).toArray()[0];
		if (!row) return 'lead not found';
		const dealer = this.dealerRow(row.address);
		if (!dealer) return 'no dealer owns this address any more';
		if (dealer.handler !== 'cloudflare') return 'this dealer is still on the old AWS intake';
		if (row.lead) {
			if (row.status !== 'failed') return 'only a failed lead can be sent again';
			this.ctx.storage.sql.exec("UPDATE leads SET status = 'pending', reason = 'sending again', attempts = 0, next_at = ? WHERE id = ?", Date.now(), id);
			return toLogRow(await this.deliver({ ...row, attempts: 0 }, dealer));
		}
		if (row.status !== 'failed' && row.status !== 'relayed') return 'only a failed or relayed lead email can be read again';
		if (rowXml(row)) return 'this email has ADF the old intake already handled';
		const email = rowEmail(row);
		if (!email) return 'this lead was logged before whole emails were kept, so it cannot be read again';
		const body = bodyText({ ...email, to: [] });
		const parsed = parseTextLead(body, row.subject);
		if (!parsed) return 'still no lead found in this email';
		const skipped = skipReason(body, row.subject);
		if (skipped) return `this email is skipped: ${skipped}`;
		const lead = await fillFromVins(parsed);
		const payload = webhookPayload(lead, row.sender, await openerLine(this.env, dealer.name, lead), dealer.location_id);
		this.ctx.storage.sql.exec(
			`UPDATE leads SET status = 'pending', reason = 'read again from the kept email, waiting to post', attempts = 0, next_at = ?,
			 customer = ?, provider = ?, email = ?, phone = ?, lead = ?, payload = ?, location_id = ? WHERE id = ?`,
			Date.now(),
			customerOf(lead),
			providerName(lead.provider, row.sender),
			lead.email.toLowerCase(),
			phoneKey(lead.phone),
			JSON.stringify(lead),
			JSON.stringify(payload),
			dealer.location_id,
			id
		);
		const updated = this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE id = ?`, id).toArray()[0];
		if (!updated) return 'lead not found';
		this.ctx.storage.sql.exec('DELETE FROM quiet_alerts WHERE address = ?', dealer.address);
		return toLogRow(await this.deliver(updated, dealer));
	}

	private insert(row: LeadInsert): LeadRow {
		const logged: LeadRow = {
			id: crypto.randomUUID(),
			received_at: Date.now(),
			address: row.address,
			sender: row.sender.slice(0, 300),
			subject: row.subject.slice(0, 300),
			status: row.status,
			reason: row.reason.slice(0, 500),
			customer: row.lead ? customerOf(row.lead) : '',
			provider: row.provider,
			attempts: 0,
			payload: JSON.stringify(row.payload)
		};
		this.ctx.storage.sql.exec(
			`INSERT INTO leads (id, hash, received_at, address, location_id, sender, subject, status, reason, customer, provider, attempts, next_at, email, phone, lead, payload, xml, raw)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			logged.id,
			row.hash,
			logged.received_at,
			logged.address,
			row.location_id,
			logged.sender,
			logged.subject,
			logged.status,
			logged.reason,
			logged.customer,
			logged.provider,
			logged.attempts,
			row.next_at,
			row.lead?.email.toLowerCase() ?? '',
			row.lead ? phoneKey(row.lead.phone) : '',
			row.lead ? JSON.stringify(row.lead) : null,
			logged.payload,
			row.xml,
			JSON.stringify(row.raw)
		);
		return logged;
	}

	/** Reads, logs and delivers one lead email sent to a dealer this router handles: ADF, or a plain-text lead email. */
	async receive(email: InboundEmail, dealer: AdfDealer): Promise<LeadLogRow> {
		const xml = findAdf(email);
		const hash = await sha256(`${dealer.address}\n${xml ?? `${email.subject}\n${email.text}\n${email.html}`}`);
		const seen = this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE hash = ?`, hash).toArray()[0];
		if (seen) return { ...toLogRow(seen), status: 'skipped', reason: 'duplicate of a lead already received' };

		const base: LeadInsert = {
			hash,
			address: dealer.address,
			location_id: dealer.location_id,
			sender: email.from,
			subject: email.subject,
			status: 'failed',
			reason: '',
			lead: null,
			provider: '',
			payload: {},
			next_at: null,
			xml,
			raw: storedEmail(email)
		};

		const skipped = skipReason(xml ?? bodyText(email), email.subject);
		if (skipped) return toLogRow(this.insert({ ...base, status: 'skipped', reason: skipped }));

		let lead: AdfLead | null;
		try {
			lead = xml ? parseAdf(xml) : textLead(email);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			const row = this.insert({ ...base, reason: `ADF could not be read: ${reason}` });
			await this.alert(`Lead at ${dealer.name} could not be read`, `<p>An ADF lead to <b>${escape(dealer.address)}</b> from ${escape(email.from)} could not be read (${escape(reason)}), so nothing went to HighLevel.</p>`);
			return toLogRow(row);
		}
		if (!lead) {
			const row = this.insert({ ...base, reason: 'no lead found in the email (no ADF, and no name with a phone or email)' });
			await this.alert(
				`Lead email at ${dealer.name} could not be read`,
				`<p>An email to <b>${escape(dealer.address)}</b> from ${escape(email.from)} (subject "${escape(email.subject)}") had no ADF and no customer name with a phone or email, so nothing went to HighLevel. Open it in the lead log to see the whole email.</p>`
			);
			return toLogRow(row);
		}
		return this.accept(base, lead, email.from, dealer);
	}

	/** Logs a lead that was read and posts it to the dealer's webhook. */
	private async accept(base: LeadInsert, parsed: AdfLead, from: string, dealer: AdfDealer): Promise<LeadLogRow> {
		const lead = await fillFromVins(parsed);
		const row = this.insert({
			...base,
			status: 'pending',
			reason: base.xml ? 'waiting to post' : 'read from a plain-text lead email, waiting to post',
			lead,
			provider: providerName(lead.provider, from),
			payload: webhookPayload(lead, from, await openerLine(this.env, dealer.name, lead), dealer.location_id),
			next_at: Date.now()
		});
		this.ctx.storage.sql.exec('DELETE FROM quiet_alerts WHERE address = ?', dealer.address);
		return toLogRow(await this.deliver(row, dealer));
	}

	/**
	 * Logs a lead email that is not delivered from here: relayed to the old AWS intake, skipped for a paused dealer, or
	 * owned by no dealer. A SendGrid retry of the same email updates its row instead of adding another.
	 */
	async logPassThrough(email: InboundEmail, dealer: AdfDealer | null, status: LeadStatus, reason: string): Promise<LeadLogRow> {
		const address = dealer?.address ?? leadAddressOf(email.to);
		const hash = `relay:${await sha256([address, email.from, email.subject, email.text, email.html, ...email.attachments].join('\n'))}`;
		const seen = this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE hash = ?`, hash).toArray()[0];
		if (seen) {
			this.ctx.storage.sql.exec('UPDATE leads SET status = ?, reason = ?, attempts = attempts + 1 WHERE id = ?', status, reason.slice(0, 500), seen.id);
			return { ...toLogRow(seen), status, reason, attempts: seen.attempts + 1 };
		}
		const { xml, lead } = readLead(email);
		const row = this.insert({
			hash,
			address,
			location_id: dealer?.location_id ?? '',
			sender: email.from,
			subject: email.subject,
			status,
			reason,
			lead,
			provider: lead ? providerName(lead.provider, email.from) : '',
			payload: {},
			next_at: null,
			xml,
			raw: storedEmail(email)
		});
		if (dealer) this.ctx.storage.sql.exec('DELETE FROM quiet_alerts WHERE address = ?', dealer.address);
		return toLogRow(row);
	}

	/** Records one send (or final failure) of a customer to a dealer's own CRM, for the dashboard. An empty address is looked up from the sub-account. */
	async recordCrmSend(send: Omit<CrmSendRow, 'at'>): Promise<void> {
		const address = send.address || ((await this.dealerAt(send.location_id))?.address ?? '');
		this.ctx.storage.sql.exec(
			'INSERT INTO crm_sends (at, location_id, contact_id, address, customer, sequence, status, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
			Date.now(),
			send.location_id,
			send.contact_id,
			address,
			send.customer.slice(0, 300),
			send.sequence,
			send.status,
			send.detail.slice(0, 1000)
		);
	}

	/** Lead counts for a time range. `offsetMinutes` is the viewer's UTC offset, as JavaScript's getTimezoneOffset gives it, so days are their days. */
	async stats(from: number, to: number, offsetMinutes: number): Promise<LeadStats> {
		const sql = this.ctx.storage.sql;
		const names = new Map((await this.dealers()).map(d => [d.address, d.name]));
		const totals = emptyCounts();
		for (const row of sql.exec<{ status: string; total: number }>('SELECT status, COUNT(*) AS total FROM leads WHERE received_at >= ? AND received_at < ? GROUP BY status', from, to)) {
			if (isStatus(row.status)) totals[row.status] = row.total;
		}

		const byDealer = new Map<string, DealerStats>();
		for (const row of sql.exec<{ address: string; status: string; total: number }>(
			'SELECT address, status, COUNT(*) AS total FROM leads WHERE received_at >= ? AND received_at < ? GROUP BY address, status',
			from,
			to
		)) {
			const entry = byDealer.get(row.address) ?? { address: row.address, name: names.get(row.address) ?? '', counts: emptyCounts(), total: 0 };
			if (isStatus(row.status)) entry.counts[row.status] = row.total;
			entry.total += row.total;
			byDealer.set(row.address, entry);
		}

		const byProvider = sql
			.exec<{ provider: string; total: number }>(
				`SELECT CASE WHEN provider = '' THEN 'Unknown' ELSE provider END AS provider, COUNT(*) AS total FROM leads
				 WHERE received_at >= ? AND received_at < ? AND status != 'skipped' GROUP BY 1 ORDER BY total DESC LIMIT ?`,
				from,
				to,
				TOP_PROVIDERS
			)
			.toArray();

		const days = new Map<string, StatusCounts>();
		for (const row of sql.exec<{ day: string; status: string; total: number }>(
			`SELECT strftime('%Y-%m-%d', (received_at / 1000) - (? * 60), 'unixepoch') AS day, status, COUNT(*) AS total FROM leads
			 WHERE received_at >= ? AND received_at < ? GROUP BY day, status ORDER BY day`,
			offsetMinutes,
			from,
			to
		)) {
			const counts = days.get(row.day) ?? emptyCounts();
			if (isStatus(row.status)) counts[row.status] = row.total;
			days.set(row.day, counts);
		}

		const skippedReasons = sql
			.exec<{ reason: string; total: number }>(
				"SELECT reason, COUNT(*) AS total FROM leads WHERE received_at >= ? AND received_at < ? AND status = 'skipped' GROUP BY reason ORDER BY total DESC LIMIT 20",
				from,
				to
			)
			.toArray();

		const crm = { sent: 0, failed: 0 };
		for (const row of sql.exec<{ status: string; total: number }>('SELECT status, COUNT(*) AS total FROM crm_sends WHERE at >= ? AND at < ? GROUP BY status', from, to)) {
			if (row.status === 'sent' || row.status === 'failed') crm[row.status] = row.total;
		}

		return {
			from: iso(from),
			to: iso(to),
			totals,
			total: Object.values(totals).reduce((a, b) => a + b, 0),
			by_dealer: [...byDealer.values()].sort((a, b) => b.total - a.total),
			by_provider: byProvider,
			by_day: [...days.entries()].map(([day, counts]) => ({ day, counts })),
			skipped_reasons: skippedReasons,
			crm
		};
	}

	/** What needs a look: quiet addresses, failed and stuck leads, addresses no dealer owns, paused dealers and CRM sends. */
	async watch(): Promise<WatchList> {
		const sql = this.ctx.storage.sql;
		const now = Date.now();
		const dealers = await this.dealers();
		const known = new Set(dealers.map(d => d.address));
		const ignored = this.ignored();
		const lastByAddress = new Map(
			sql.exec<{ address: string; at: number }>('SELECT address, MAX(received_at) AS at FROM leads GROUP BY address').toArray().map(r => [r.address, r.at])
		);
		const quiet = dealers
			.filter(d => !d.paused && d.quiet_hours > 0)
			.flatMap(d => {
				const last = lastByAddress.get(d.address);
				if (last === undefined || now - last < d.quiet_hours * HOUR_MS) return [];
				return [{ address: d.address, name: d.name, last_lead: iso(last), hours: Math.floor((now - last) / HOUR_MS), quiet_hours: d.quiet_hours }];
			});
		const rows = (where: string, ...params: SqlStorageValue[]): LeadLogRow[] =>
			sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE ${where} ORDER BY received_at DESC LIMIT ?`, ...params, WATCH_ROWS).toArray().map(toLogRow);
		const unknown = sql
			.exec<{ address: string; total: number; at: number }>(
				'SELECT address, COUNT(*) AS total, MAX(received_at) AS at FROM leads WHERE received_at >= ? GROUP BY address ORDER BY at DESC',
				now - WATCH_UNKNOWN_DAYS * DAY_MS
			)
			.toArray()
			.filter(r => !known.has(r.address) && !ignored.includes(r.address))
			.map(r => ({ address: r.address, total: r.total, last_lead: iso(r.at) }));
		const crmSends = sql
			.exec<Omit<CrmSendRow, 'at' | 'status'> & { at: number; status: CrmSendStatus }>(
				'SELECT at, location_id, contact_id, address, customer, sequence, status, detail FROM crm_sends ORDER BY at DESC LIMIT ?',
				WATCH_ROWS
			)
			.toArray()
			.map(r => ({ ...r, at: iso(r.at) }));
		return {
			quiet,
			failed: rows("status = 'failed' AND received_at >= ?", now - WATCH_FAILED_DAYS * DAY_MS),
			pending: rows("status = 'pending'"),
			unknown,
			paused: dealers.filter(d => d.paused),
			crm_sends: crmSends,
			ignored,
			last_lead: Object.fromEntries([...lastByAddress.entries()].map(([address, at]) => [address, iso(at)]))
		};
	}

	private ignored(): string[] {
		const value = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM settings WHERE key = ?', IGNORED_SETTING).toArray()[0]?.value;
		return value ? (JSON.parse(value) as string[]) : [];
	}

	async isIgnored(address: string): Promise<boolean> {
		return this.ignored().includes(address);
	}

	/**
	 * Ignores an address no dealer owns (a former client's): its lead emails are dropped without logging or relaying,
	 * and the leads already logged for it are removed. Returns null when a dealer still owns the address.
	 */
	async setIgnored(address: string, ignored: boolean): Promise<string[] | null> {
		if (ignored && this.dealerRow(address)) return null;
		const next = ignored ? [...new Set([...this.ignored(), address])].sort() : this.ignored().filter(a => a !== address);
		this.ctx.storage.sql.exec('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', IGNORED_SETTING, JSON.stringify(next));
		if (ignored) this.ctx.storage.sql.exec("DELETE FROM leads WHERE address = ? AND status != 'pending'", address);
		return next;
	}

	/** The secret in the dashboard's private link, made on first use. `rotate` replaces it, so the old link stops working. */
	async dashboardKey(rotate = false): Promise<string> {
		const current = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM settings WHERE key = ?', DASHBOARD_KEY_SETTING).toArray()[0]?.value;
		if (current && !rotate) return current;
		const bytes = crypto.getRandomValues(new Uint8Array(24));
		const key = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
		this.ctx.storage.sql.exec('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', DASHBOARD_KEY_SETTING, key);
		return key;
	}

	/** Posts a pending lead to the dealer's webhook, then records the outcome and when to try again. */
	private async deliver(row: LeadRow, dealer: AdfDealer): Promise<LeadRow> {
		if (!dealer.webhook) {
			const reason = "held until the dealer's HighLevel account is connected";
			this.ctx.storage.sql.exec("UPDATE leads SET status = 'pending', reason = ?, next_at = NULL WHERE id = ?", reason, row.id);
			return { ...row, status: 'pending', reason };
		}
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
				`<p>The lead from <b>${escape(row.customer)}</b> (${escape(row.provider)}) to ${escape(dealer.address)} could not be posted to the dealer's HighLevel webhook after ${attempts} tries.</p><p>Last error: ${escape(problem)}</p><p>Use Resend on the lead dashboard's Watch list once the webhook is fixed.</p>`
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
		await this.sendDue(dealers, now);
		await this.checkQuiet(dealers, now);
		this.ctx.storage.sql.exec('DELETE FROM leads WHERE received_at < ?', now - KEEP_DAYS * DAY_MS);
		this.ctx.storage.sql.exec('DELETE FROM crm_sends WHERE at < ?', now - KEEP_DAYS * DAY_MS);
		this.ctx.storage.sql.exec('DELETE FROM health_alerts WHERE alerted_at < ?', now - KEEP_DAYS * DAY_MS);
		await this.ctx.storage.deleteAlarm();
		await this.schedule();
	}

	/** Posts every retry that is due (or, for the health check, overdue by `graceMs`). */
	private async sendDue(dealers: AdfDealer[], now: number, graceMs = 0): Promise<number> {
		const due = this.ctx.storage.sql.exec<LeadRow>(`SELECT ${LOG_COLUMNS} FROM leads WHERE status = 'pending' AND next_at <= ?`, now - graceMs).toArray();
		for (const row of due) {
			const dealer = dealers.find(d => d.address === row.address);
			if (dealer) await this.deliver(row, dealer);
			else this.ctx.storage.sql.exec("UPDATE leads SET status = 'failed', reason = 'dealer was removed', next_at = NULL WHERE id = ?", row.id);
		}
		return due.length;
	}

	/**
	 * Run by the Worker's 10 minute cron, apart from the router's own alarm, so problems are caught with no one
	 * watching: retries the alarm missed are sent (and the alarm set again), quiet dealers are checked, relays to AWS that SendGrid's own retries
	 * have not fixed are emailed once, and a lead intake that has gone silent is emailed once per silent spell.
	 */
	async health(): Promise<void> {
		const now = Date.now();
		const sql = this.ctx.storage.sql;
		const dealers = await this.dealers();
		const overdue = await this.sendDue(dealers, now, OVERDUE_MS);
		if (overdue > 0) console.warn(`adf health: sent ${overdue} overdue retries the alarm missed`);
		await this.checkQuiet(dealers, now);
		await this.schedule();

		const stuck = sql
			.exec<LeadRow>(
				`SELECT ${LOG_COLUMNS} FROM leads WHERE status = 'failed' AND reason LIKE 'relay to AWS failed%' AND received_at < ? AND received_at > ?
				 AND id NOT IN (SELECT id FROM health_alerts) ORDER BY received_at`,
				now - RELAY_STUCK_MS,
				now - DAY_MS
			)
			.toArray();
		if (stuck.length > 0) {
			for (const row of stuck) sql.exec('INSERT OR IGNORE INTO health_alerts (id, alerted_at) VALUES (?, ?)', row.id, now);
			const items = stuck.map(r => `<li>${escape(r.address)}: ${escape(r.subject)} (${new Date(r.received_at).toISOString().slice(0, 16).replace('T', ' ')} UTC): ${escape(r.reason)}</li>`).join('');
			await this.alert(
				`${stuck.length} lead email${stuck.length === 1 ? '' : 's'} could not reach the old AWS intake`,
				`<p>These were for dealers still on AWS. The relay failed and has not worked on SendGrid's retries for over 30 minutes, so they may not be in HighLevel:</p><ul>${items}</ul><p>Check that https://app.ghlsupportbot.com is up, or move the dealer to Cloudflare.</p>`
			);
		}

		const last = sql.exec<{ at: number | null }>('SELECT MAX(received_at) AS at FROM leads').toArray()[0]?.at ?? null;
		if (last !== null && now - last >= INTAKE_SILENT_MS) {
			const alertedFor = sql.exec<{ value: string }>('SELECT value FROM settings WHERE key = ?', INTAKE_SILENT_SETTING).toArray()[0]?.value;
			if (alertedFor !== String(last)) {
				sql.exec('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', INTAKE_SILENT_SETTING, String(last));
				await this.alert(
					`No lead emails at all in ${Math.round((now - last) / HOUR_MS)} hours`,
					`<p>No lead email has reached the lead system for any dealer since ${new Date(last).toISOString().slice(0, 16).replace('T', ' ')} UTC. Usually that means the SendGrid Inbound Parse for leads.rockstarcrm.app is not posting to the Worker any more. Check SendGrid > Settings > Inbound Parse.</p>`
				);
			}
		}
	}

	/** One email per quiet spell for each active dealer (on Cloudflare or still relayed to AWS) that has had no lead for its quiet_hours. */
	private async checkQuiet(dealers: AdfDealer[], now: number): Promise<void> {
		for (const dealer of dealers) {
			if (dealer.paused || dealer.quiet_hours <= 0) continue;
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
