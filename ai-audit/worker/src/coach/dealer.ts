import Anthropic from '@anthropic-ai/sdk';
import { DurableObject } from 'cloudflare:workers';
import type { Env } from '../types';
import { DIRECTORY_NAME, type CoachDirectory } from './directory';
import * as ghl from './ghl';
import { PRACTICE_CODE_DAYS, PRACTICE_CODE_GRACE_DAYS, checkFixes, practiceBrief, practiceLines, scorePractice, type PracticeBrief } from './practice';
import { coachingEmail, digestEmail, noteBody, usDate } from './render';
import { rosterMatch } from './roster';
import { totals } from './rubric';
import { scoreCall, transcriptText } from './score';
import {
	PRACTICE_LABELS,
	isInboundDepartment,
	isStaffDepartment,
	type CallAnalysis,
	type CallMessage,
	type CallRecord,
	type DealerConfig,
	type DealerConfigInput,
	type Department,
	type InboundDepartment,
	type PracticeSource,
	type PublicDealerConfig,
	type StaffMember
} from './types';

const CONFIG_KEY = 'config';
const DIGEST_KEY = 'last_digest';
const LAST_CHECK_KEY = 'last_check';
const LISTED_KEY = 'listed';
const ATTEMPTS_PREFIX = 'attempts:';
const POLL_EVERY_MS = 5 * 60 * 1000;
/** Calls are scored once they are this old, so HighLevel has finished the transcript. */
const SCORE_AFTER_MS = 10 * 60 * 1000;
const GIVE_UP_ON_TRANSCRIPT_MS = 3 * 60 * 60 * 1000;
const MAX_CALLS_PER_RUN = 8;
const MAX_ATTEMPTS = 3;
const DIGEST_HOUR = 7;
const DEFAULT_MIN_SECONDS = 60;
const STAFF_VIEW_DAYS = 30;
const WAIT_FOR_TURN_MS = 45 * 1000;
const WAIT_STEP_MS = 500;

export type CoachResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string };

const fail = (status: number, error: string): CoachResult<never> => ({ ok: false, status, error });

export interface DealerStatus {
	config: PublicDealerConfig;
	/** How many calls HighLevel returned on the last automatic check, and when. */
	last_check: { at: string; calls_seen: number; newest: string; error: string } | null;
	scored: number;
	skipped: number;
	errors: number;
	next_run: string | null;
}

export interface RunReport {
	looked_at: number;
	/** Date range of the calls HighLevel returned. */
	newest: string;
	oldest: string;
	processed: Array<Pick<CallRecord, 'id' | 'status' | 'skip_reason' | 'percent' | 'staff_name'>>;
}

const summary = (record: CallRecord): RunReport['processed'][number] => ({
	id: record.id,
	status: record.status,
	skip_reason: record.skip_reason,
	percent: record.percent,
	staff_name: record.staff_name
});

const departmentMap = (value: Record<string, InboundDepartment> | undefined): Record<string, InboundDepartment> =>
	Object.fromEntries(Object.entries(value ?? {}).filter((entry): entry is [string, InboundDepartment] => isInboundDepartment(entry[1])));

const outbound = (call: CallMessage): boolean => call.direction === 'outbound';

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Lower case letters and digits only, so "McCloskey Motors" and "mccloskey motors, inc." compare. */
const plain = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** True when a dealership name said on a call means this dealership: one name contains the other. */
const sameDealership = (name: string, heard: string): boolean => {
	const [x, y] = [plain(name), plain(heard)];
	return x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x));
};

/** Who is copied on a call's email: the caller's own managers on a practice call, else this dealership's. */
const managersFor = (config: DealerConfig, record: CallRecord): string[] => record.practice?.managers ?? config.managers;

type DealerLink = Pick<DealerConfig, 'location_id' | 'name' | 'view_key'>;

/** A staff member found at a dealership, with the managers who get their practice scorecards. */
export interface PracticeCaller {
	id: string;
	name: string;
	email: string;
	managers: string[];
	dealer: DealerLink;
}

const MAX_STAFF = 200;

/** Keeps the well-formed entries of a staff list: a name and a department, with the phone and email tidied. */
const staffList = (value: StaffMember[] | undefined): StaffMember[] =>
	(value ?? [])
		.map(member => ({
			name: (member.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 80),
			department: member.department,
			phone: (member.phone ?? '').replace(/[^+\d]/g, '').slice(0, 20),
			email: (member.email ?? '').trim().toLowerCase().slice(0, 200)
		}))
		.filter(member => member.name && isStaffDepartment(member.department))
		.slice(0, MAX_STAFF);

/** A call as the dashboard shows it: the staff member under the name on the dealership's staff list. */
const attributed = (config: DealerConfig, record: CallRecord): CallRecord => {
	const listed = rosterMatch(config.staff ?? [], { email: record.staff_email, name: record.staff_name });
	return listed && listed.name !== record.staff_name ? { ...record, staff_name: listed.name } : record;
};

const link = (config: DealerConfig): DealerLink => ({ location_id: config.location_id, name: config.name, view_key: config.view_key });

const DAY_MS = 24 * 60 * 60 * 1000;

/** The real call a practice code points at, with who to credit when the practice caller is not matched. */
export interface CodedCall {
	record: CallRecord;
	dealer: DealerLink;
	managers: string[];
}

/** One dealership's Call Coach: its settings, every scored call, the poll that finds new calls, and the 7 AM digest. */
export class DealerCoach extends DurableObject<Env> {
	private busy = false;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		this.createTables();
	}

	private createTables(): void {
		this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS calls (id TEXT PRIMARY KEY, local_date TEXT NOT NULL, status TEXT NOT NULL, record TEXT NOT NULL)');
		this.ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS calls_by_date ON calls (local_date, status)');
	}

	private directory(): DurableObjectStub<CoachDirectory> {
		return this.env.COACH_DIRECTORY.get(this.env.COACH_DIRECTORY.idFromName(DIRECTORY_NAME));
	}

	/** Puts this dealership on the setup page's list. Done once, and again by the poll for dealerships saved before the list existed. */
	private async list(config: DealerConfig): Promise<void> {
		if (await this.ctx.storage.get<boolean>(LISTED_KEY)) return;
		await this.directory().add(config.location_id);
		await this.ctx.storage.put(LISTED_KEY, true);
	}

	/** Removes the dealership for good: its settings, token and every scored call. Notes already in HighLevel stay. */
	async remove(locationId: string): Promise<CoachResult<{ removed: true }>> {
		await this.ctx.storage.deleteAlarm();
		await this.ctx.storage.deleteAll();
		this.createTables();
		await this.directory().remove(locationId);
		return { ok: true, value: { removed: true } };
	}

	private client(): Anthropic {
		return new Anthropic({
			apiKey: this.env.ANTHROPIC_API_KEY,
			maxRetries: 2,
			...(this.env.ANTHROPIC_BASE_URL ? { baseURL: this.env.ANTHROPIC_BASE_URL } : {})
		});
	}

	private config(): Promise<DealerConfig | undefined> {
		return this.ctx.storage.get<DealerConfig>(CONFIG_KEY);
	}

	private publicConfig(config: DealerConfig): PublicDealerConfig {
		const { token, ...rest } = config;
		return { ...rest, has_token: Boolean(token) };
	}

	private localParts(config: DealerConfig, at: Date): { date: string; time: string; hour: number } {
		const date = new Intl.DateTimeFormat('en-CA', { timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
		const time = new Intl.DateTimeFormat('en-US', { timeZone: config.timezone, hour: 'numeric', minute: '2-digit' }).format(at);
		const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: config.timezone, hour: 'numeric', hourCycle: 'h23' }).format(at));
		return { date, time, hour };
	}

	private stored(id: string): CallRecord | undefined {
		const row = this.ctx.storage.sql.exec<{ record: string }>('SELECT record FROM calls WHERE id = ?', id).toArray()[0];
		return row ? (JSON.parse(row.record) as CallRecord) : undefined;
	}

	private store(record: CallRecord): void {
		this.ctx.storage.sql.exec('INSERT OR REPLACE INTO calls (id, local_date, status, record) VALUES (?, ?, ?, ?)', record.id, record.local_date, record.status, JSON.stringify(record));
	}

	private scoredOn(date: string): CallRecord[] {
		return this.ctx.storage.sql
			.exec<{ record: string }>("SELECT record FROM calls WHERE local_date = ? AND status = 'scored'", date)
			.toArray()
			.map(row => JSON.parse(row.record) as CallRecord);
	}

	/** Creates or updates the dealership's settings. The token is checked against HighLevel before it is saved. */
	async configure(locationId: string, input: DealerConfigInput): Promise<CoachResult<DealerStatus>> {
		const current = await this.config();
		const token = input.token?.trim() || current?.token || '';
		if (!token) return fail(400, 'A HighLevel Private Integration token is required.');
		let found: { name: string; timezone: string };
		try {
			found = await ghl.location({ token, location_id: locationId });
			if (await ghl.readsAnotherLocation({ token, location_id: locationId })) {
				return fail(400, 'That token reads calls from a different sub-account. Create the Private Integration token inside this dealership\'s own sub-account and paste that one.');
			}
		} catch (error) {
			return fail(400, `HighLevel did not accept that token for this sub-account: ${errorText(error)}`);
		}
		const config: DealerConfig = {
			location_id: locationId,
			name: input.name?.trim() || current?.name || found.name || 'Dealership',
			token,
			timezone: input.timezone?.trim() || current?.timezone || found.timezone || 'America/Chicago',
			enabled: input.enabled ?? current?.enabled ?? true,
			send_emails: input.send_emails ?? current?.send_emails ?? true,
			score_outbound: input.score_outbound ?? current?.score_outbound ?? false,
			managers: (input.managers ?? current?.managers ?? []).map(m => m.trim().toLowerCase()).filter(m => m.includes('@')),
			staff: staffList(input.staff ?? current?.staff),
			scripts: Object.fromEntries(Object.entries({ ...current?.scripts, ...input.scripts }).filter(([, script]) => script.trim())),
			numbers: departmentMap(input.numbers ?? current?.numbers),
			users: departmentMap(input.users ?? current?.users),
			default_department: isInboundDepartment(input.default_department) ? input.default_department : (current?.default_department ?? 'sales'),
			min_seconds: Math.max(0, Math.round(input.min_seconds ?? current?.min_seconds ?? DEFAULT_MIN_SECONDS)),
			view_key: current?.view_key ?? crypto.randomUUID().replaceAll('-', ''),
			scoring_started_at: input.scoring_started_at ?? current?.scoring_started_at ?? new Date().toISOString()
		};
		try {
			new Intl.DateTimeFormat('en-US', { timeZone: config.timezone });
		} catch {
			return fail(400, `"${config.timezone}" is not a time zone. Use one like America/Chicago.`);
		}
		await this.ctx.storage.put(CONFIG_KEY, config);
		await this.list(config);
		if (config.enabled) await this.ctx.storage.setAlarm(Date.now() + 1000);
		else await this.ctx.storage.deleteAlarm();
		return this.status();
	}

	async status(): Promise<CoachResult<DealerStatus>> {
		const config = await this.config();
		if (!config) return fail(404, 'This dealership is not set up yet.');
		const count = (status: string): number => this.ctx.storage.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM calls WHERE status = ?', status).one().n;
		const alarm = await this.ctx.storage.getAlarm();
		return {
			ok: true,
			value: { config: this.publicConfig(config), last_check: (await this.ctx.storage.get<DealerStatus['last_check']>(LAST_CHECK_KEY)) ?? null, scored: count('scored'), skipped: count('skipped'), errors: count('error'), next_run: alarm ? new Date(alarm).toISOString() : null }
		};
	}

	/** The token and sub-account for a valid view key, so the Worker can stream a recording. */
	async access(key: string): Promise<Pick<DealerConfig, 'token' | 'location_id' | 'name' | 'view_key'> | null> {
		const config = await this.config();
		if (!config || !key || key !== config.view_key) return null;
		return { token: config.token, location_id: config.location_id, name: config.name, view_key: config.view_key };
	}

	/** The token and sub-account for the lead safety net, which reads and tags contacts with the dealership's own token. */
	async leadWatchAccess(): Promise<Pick<DealerConfig, 'token' | 'location_id'> | null> {
		const config = await this.config();
		return config ? { token: config.token, location_id: config.location_id } : null;
	}

	async day(key: string, date: string | null): Promise<CoachResult<{ date: string; today: string; records: CallRecord[]; staff: StaffMember[] }>> {
		const config = await this.config();
		if (!config || key !== config.view_key) return fail(404, 'not found');
		const now = Date.now();
		const today = this.localParts(config, new Date(now)).date;
		const yesterday = this.localParts(config, new Date(now - 24 * 60 * 60 * 1000)).date;
		const chosen = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : this.scoredOn(today).length > 0 ? today : yesterday;
		return { ok: true, value: { date: chosen, today, records: this.scoredOn(chosen).map(record => attributed(config, record)), staff: config.staff ?? [] } };
	}

	/** Every scored call of the last 30 days, for the dashboard's by-staff view. */
	async recent(key: string): Promise<CoachResult<{ days: number; today: string; records: CallRecord[]; staff: StaffMember[] }>> {
		const config = await this.config();
		if (!config || key !== config.view_key) return fail(404, 'not found');
		const now = Date.now();
		const since = this.localParts(config, new Date(now - STAFF_VIEW_DAYS * 24 * 60 * 60 * 1000)).date;
		const records = this.ctx.storage.sql
			.exec<{ record: string }>("SELECT record FROM calls WHERE local_date >= ? AND status = 'scored'", since)
			.toArray()
			.map(row => attributed(config, JSON.parse(row.record) as CallRecord));
		return { ok: true, value: { days: STAFF_VIEW_DAYS, today: this.localParts(config, new Date(now)).date, records, staff: config.staff ?? [] } };
	}

	async call(key: string, id: string): Promise<CoachResult<CallRecord>> {
		const config = await this.config();
		if (!config || key !== config.view_key) return fail(404, 'not found');
		const record = this.stored(id);
		return record && record.status === 'scored' ? { ok: true, value: attributed(config, record) } : fail(404, 'not found');
	}

	/**
	 * The token and sub-account that hold a practice call's recording, for the dealership whose staff member made the
	 * call. Given only for a call stored here as a practice call of that dealership.
	 */
	async practiceAccess(id: string, dealerLocation: string): Promise<Pick<DealerConfig, 'token' | 'location_id'> | null> {
		const config = await this.config();
		const record = this.stored(id);
		if (!config || record?.status !== 'scored' || record.practice?.dealer?.location_id !== dealerLocation) return null;
		return { token: config.token, location_id: config.location_id };
	}

	/** A scored call here, for a practice call that replays it by its code. */
	async codedCall(id: string): Promise<CodedCall | null> {
		const config = await this.config();
		const record = this.stored(id);
		if (!config || record?.status !== 'scored' || record.practice) return null;
		return { record: attributed(config, record), dealer: link(config), managers: config.managers };
	}

	/** What Rex needs to replay a scored call here, or null when there is no such call. */
	async practiceBrief(id: string, code: string): Promise<PracticeBrief | null> {
		const coded = await this.codedCall(id);
		const config = await this.config();
		if (!coded || !config) return null;
		return practiceBrief(coded.record, config.name, code, usDate(coded.record.local_date));
	}

	/** Gives a newly scored call its practice code. Scoring goes on without one if the code cannot be issued. */
	private async givePracticeCode(config: DealerConfig, record: CallRecord): Promise<void> {
		if (practiceLines(this.env.COACH_PRACTICE_LINES).length === 0) return;
		const expires = Date.now() + PRACTICE_CODE_DAYS * DAY_MS;
		try {
			const code = await this.directory().issueCode(config.location_id, record.id, expires, expires + PRACTICE_CODE_GRACE_DAYS * DAY_MS);
			record.practice_code = { code, expires_at: new Date(expires).toISOString(), good_through: this.localParts(config, new Date(expires)).date };
		} catch (error) {
			console.error(`call coach ${config.location_id} practice code ${record.id}: ${errorText(error)}`);
		}
	}

	/**
	 * Sends an email from this sub-account to one address, for Worker features that notify Rockstar staff. Returns false
	 * when this sub-account is not set up for Call Coach.
	 */
	async notify(to: string, subject: string, html: string): Promise<boolean> {
		const config = await this.config();
		if (!config?.token) return false;
		await ghl.sendEmail(config, await ghl.contactForEmail(config, to, '', ''), subject, html, []);
		return true;
	}

	/** Keeps this dealership's copy of a practice call one of its staff made on another sub-account's practice line. */
	async addPractice(record: CallRecord, host: string): Promise<void> {
		const config = await this.config();
		if (!config || !record.practice || record.status !== 'scored') return;
		const local = this.localParts(config, new Date(record.at));
		this.store({
			...record,
			local_date: local.date,
			local_time: local.time,
			contact_id: '',
			conversation_id: '',
			delivery: { note_added: true, email_sent: true },
			practice: {
				scenario: record.practice.scenario,
				difficulty: record.practice.difficulty,
				dealership: record.practice.dealership,
				managers: record.practice.managers,
				host,
				...(record.practice.source ? { source: record.practice.source } : {})
			}
		});
	}

	/**
	 * Scores new calls now. With a message id it scores that one call, even an old one, which is how a dealership is
	 * tested before go-live. `deliver: false` scores without writing the note or sending email.
	 */
	async run(options: { message_id?: string; deliver?: boolean } = {}): Promise<CoachResult<RunReport>> {
		const config = await this.config();
		if (!config) return fail(404, 'This dealership is not set up yet.');
		if (!(await this.turn())) return fail(409, 'The automatic check is still running. Try again in a minute.');
		this.busy = true;
		try {
			return { ok: true, value: await this.poll(config, options) };
		} catch (error) {
			return fail(502, errorText(error));
		} finally {
			this.busy = false;
		}
	}

	/** Waits for a run in progress (usually the automatic check) to finish. False when it is still going after the wait. */
	private async turn(): Promise<boolean> {
		const deadline = Date.now() + WAIT_FOR_TURN_MS;
		while (this.busy && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, WAIT_STEP_MS));
		return !this.busy;
	}

	async alarm(): Promise<void> {
		const config = await this.config();
		if (!config?.enabled) return;
		await this.list(config).catch(error => console.error(`call coach ${config.location_id} listing: ${errorText(error)}`));
		if (!this.busy) {
			this.busy = true;
			try {
				const report = await this.poll(config, {});
				await this.ctx.storage.put(LAST_CHECK_KEY, { at: new Date().toISOString(), calls_seen: report.looked_at, newest: report.newest, error: '' });
				await this.digest(config);
			} catch (error) {
				await this.ctx.storage.put(LAST_CHECK_KEY, { at: new Date().toISOString(), calls_seen: 0, newest: '', error: errorText(error).slice(0, 300) });
				console.error(`call coach ${config.location_id}: ${errorText(error)}`);
			} finally {
				this.busy = false;
			}
		}
		await this.ctx.storage.setAlarm(Date.now() + POLL_EVERY_MS);
	}

	private async poll(config: DealerConfig, options: { message_id?: string; deliver?: boolean }): Promise<RunReport> {
		if (options.message_id) {
			const search = await ghl.findCall(config, options.message_id);
			const record = search.call ? await this.process(config, search.call, options.deliver !== false, true) : undefined;
			return { looked_at: search.looked_at, newest: search.newest, oldest: search.oldest, processed: record ? [summary(record)] : [] };
		}
		const calls = await ghl.recentCalls(config);
		const now = Date.now();
		const due = calls.filter(call => {
			const at = Date.parse(call.dateAdded);
			return (
				(call.direction === 'inbound' || (call.direction === 'outbound' && config.score_outbound)) &&
				call.status === 'completed' &&
				(call.meta?.call?.duration ?? 0) >= config.min_seconds &&
				at >= Date.parse(config.scoring_started_at) &&
				now - at >= SCORE_AFTER_MS &&
				!this.stored(call.id)
			);
		});
		const report: RunReport = { looked_at: calls.length, newest: calls[0]?.dateAdded ?? '', oldest: calls[calls.length - 1]?.dateAdded ?? '', processed: [] };
		await this.finishDeliveries(config, calls);
		for (const call of due.reverse().slice(0, MAX_CALLS_PER_RUN)) {
			const record = await this.process(config, call, options.deliver !== false, false);
			if (record) report.processed.push(summary(record));
		}
		return report;
	}

	private blank(config: DealerConfig, call: CallMessage, department: Department): CallRecord {
		const local = this.localParts(config, new Date(call.dateAdded));
		return {
			id: call.id,
			at: call.dateAdded,
			local_date: local.date,
			local_time: local.time,
			status: 'skipped',
			skip_reason: '',
			direction: outbound(call) ? 'outbound' : 'inbound',
			department,
			user_id: call.userId ?? '',
			staff_name: 'Unassigned',
			staff_email: '',
			contact_id: call.contactId ?? '',
			conversation_id: call.conversationId ?? '',
			customer_phone: (outbound(call) ? call.to : call.from) ?? '',
			customer_first: '',
			customer_last: '',
			duration: call.meta?.call?.duration ?? 0,
			earned: 0,
			possible: 0,
			percent: 0,
			appointment_set: false,
			analysis: null,
			delivery: {}
		};
	}

	/**
	 * Finds the staff member who called the practice line among this dealership's users: by the phone they called from,
	 * else by their name when they named this dealership on the call.
	 */
	async practiceCaller(query: { phone: string; name: string; dealership: string }): Promise<PracticeCaller | null> {
		const config = await this.config();
		if (!config) return null;
		const found = (id: string, name: string, email: string): PracticeCaller => ({ id, name, email, managers: config.managers, dealer: link(config) });
		const named = sameDealership(config.name, query.dealership);
		const staff = config.staff ?? [];
		const listed = rosterMatch(staff, { phone: query.phone }) ?? (named ? rosterMatch(staff, { name: query.name }) : undefined);
		try {
			const people = await ghl.users(config);
			const phone = ghl.phoneKey(query.phone);
			const byPhone = phone ? people.filter(p => ghl.phoneKey(p.phone) === phone) : [];
			const person = byPhone.length === 1 ? byPhone[0] : listed ? ghl.userNamed(people, listed.name) : named ? ghl.userNamed(people, query.name) : undefined;
			const fullName = person ? [person.first, person.last].filter(Boolean).join(' ') : '';
			const onList = listed ?? (person ? rosterMatch(staff, { email: person.email, name: fullName }) : undefined);
			if (!person && !onList) return null;
			return found(person?.id ?? '', onList?.name || fullName, person?.email || onList?.email || '');
		} catch {
			return listed ? found('', listed.name, listed.email) : null;
		}
	}

	/** Looks for the practice caller at every dealership set up for Call Coach, this one first. */
	private async findPracticeCaller(config: DealerConfig, query: { phone: string; name: string; dealership: string }): Promise<PracticeCaller | null> {
		const own = await this.practiceCaller(query);
		if (own) return own;
		const others = (await this.directory().list()).filter(id => id !== config.location_id);
		const found = await Promise.all(others.map(id => this.env.DEALER_COACH.get(this.env.DEALER_COACH.idFromName(id)).practiceCaller(query).catch(() => null)));
		const matches = found.filter((caller): caller is PracticeCaller => caller !== null);
		return matches.length === 1 ? (matches[0] ?? null) : null;
	}

	/**
	 * Fills in a practice call's record. The staff member is the caller: a user of a dealership set up for Call Coach
	 * when one matches, else whoever the call's contact and the call itself say they are.
	 */
	private async practiceRecord(config: DealerConfig, call: CallMessage, record: CallRecord, analysis: CallAnalysis, transcript: string): Promise<void> {
		const heard = analysis.practice;
		if (!heard) return;
		const contact = call.contactId ? await ghl.contact(config, call.contactId).catch(() => undefined) : undefined;
		const coded = await this.codedSource(config, heard.code_heard);
		const matched = await this.findPracticeCaller(config, { phone: call.from ?? '', name: analysis.staff_name_heard, dealership: heard.dealership_heard || coded?.dealer.name || '' });
		const caller: PracticeCaller | null =
			matched ?? (coded ? { id: coded.record.user_id, name: coded.record.staff_name, email: coded.record.staff_email, managers: coded.managers, dealer: coded.dealer } : null);
		const [heardFirst, ...heardLast] = analysis.staff_name_heard.split(' ');
		const [callerFirst, ...callerLast] = (caller?.name ?? '').split(' ');
		const first = callerFirst || contact?.first || heardFirst || '';
		const last = caller ? callerLast.join(' ') : contact?.last || heardLast.join(' ');
		const email = (caller?.email || contact?.email || (heard.email_heard.includes('@') ? heard.email_heard : '')).toLowerCase();
		const dealership = caller?.dealer.name || heard.dealership_heard;
		const source = coded ? await this.practiceSource(config, heard.code_heard, coded, transcript) : undefined;
		record.user_id = caller?.id ?? '';
		record.staff_name = [first, last].filter(Boolean).join(' ') || 'Practice caller';
		record.staff_email = email;
		record.customer_first = `Rex (${PRACTICE_LABELS[heard.scenario]} practice)`;
		record.customer_last = '';
		record.practice = {
			scenario: heard.scenario,
			difficulty: heard.difficulty,
			dealership,
			managers: caller ? caller.managers : config.managers,
			...(caller && caller.dealer.location_id !== config.location_id ? { dealer: caller.dealer } : {}),
			...(source ? { source } : {})
		};
		if (contact && call.contactId) {
			const fields = {
				...(!contact.first && first ? { firstName: first } : {}),
				...(!contact.last && last ? { lastName: last } : {}),
				...(!contact.email && email ? { email } : {}),
				...(dealership ? { companyName: dealership } : {})
			};
			if (Object.keys(fields).length > 0) {
				await ghl.updateContact(config, call.contactId, fields).catch(error => console.error(`call coach ${config.location_id} practice contact ${call.contactId}: ${errorText(error)}`));
			}
		}
	}

	/** The scored call a practice code points at, while the code is good (with a day's grace for scoring). */
	private async codedSource(config: DealerConfig, code: string): Promise<CodedCall | null> {
		if (!code) return null;
		const entry = await this.directory().findCode(code);
		if (!entry || Date.now() > entry.expires + PRACTICE_CODE_GRACE_DAYS * DAY_MS) return null;
		if (entry.location_id === config.location_id) return this.codedCall(entry.call_id);
		return this.env.DEALER_COACH.get(this.env.DEALER_COACH.idFromName(entry.location_id))
			.codedCall(entry.call_id)
			.catch(() => null);
	}

	/** The real call behind a practice call, with each of its tune-ups judged on the practice call. */
	private async practiceSource(config: DealerConfig, code: string, coded: CodedCall, transcript: string): Promise<PracticeSource> {
		const tuneUps = coded.record.analysis?.tune_ups ?? [];
		const fixes = await checkFixes(this.client(), this.env.MODEL, transcript, tuneUps).catch(error => {
			console.error(`call coach ${config.location_id} practice fixes for ${code}: ${errorText(error)}`);
			return [];
		});
		return {
			code,
			location_id: coded.dealer.location_id,
			call_id: coded.record.id,
			staff_name: coded.record.staff_name,
			local_date: coded.record.local_date,
			percent: coded.record.percent,
			fixes
		};
	}

	/** Scores one call and delivers the results. Returns nothing when the transcript is not ready yet. */
	private async process(config: DealerConfig, call: CallMessage, deliver: boolean, forced: boolean): Promise<CallRecord | undefined> {
		const practice = !outbound(call) && Boolean(call.to) && practiceLines(this.env.COACH_PRACTICE_LINES).includes(call.to ?? '');
		const known: Department | undefined = outbound(call) ? 'outbound' : ((call.to ? config.numbers[call.to] : undefined) ?? (call.userId ? config.users[call.userId] : undefined));
		const record = this.blank(config, call, known ?? config.default_department);
		const earlier = this.stored(call.id);
		record.delivery = earlier?.delivery ?? {};
		if (earlier?.practice_code) record.practice_code = earlier.practice_code;
		const attemptsKey = ATTEMPTS_PREFIX + call.id;
		try {
			const transcript = transcriptText(await ghl.transcription(config, call.id), practice ? { ours: 'Rex', caller: 'Rep' } : undefined);
			if (!transcript) {
				if (!forced && Date.now() - Date.parse(call.dateAdded) < GIVE_UP_ON_TRANSCRIPT_MS) return undefined;
				record.skip_reason = 'HighLevel has no transcript for this call';
				this.store(record);
				return record;
			}
			const analysis = practice
				? await scorePractice(this.client(), this.env.MODEL, { transcript, durationSeconds: record.duration })
				: await scoreCall(this.client(), this.env.MODEL, {
						dealer: config,
						department: record.department,
						departmentKnown: Boolean(known),
						transcript,
						durationSeconds: record.duration
					});
			record.analysis = analysis;
			record.department = analysis.department;
			if (!analysis.scoreable) {
				record.skip_reason = analysis.skip_reason || 'not a scoreable call';
				this.store(record);
				return record;
			}
			if (practice) {
				await this.practiceRecord(config, call, record, analysis, transcript);
			} else {
				const customer = call.contactId ? await ghl.contact(config, call.contactId).catch(() => undefined) : undefined;
				const staff = await this.staff(config, call, analysis.staff_name_heard, customer?.assigned_to ?? '');
				const heard = analysis.customer_name_heard.split(' ');
				record.user_id = staff?.id ?? '';
				const named = [staff?.first, staff?.last].filter(Boolean).join(' ') || analysis.staff_name_heard;
				const listed = rosterMatch(config.staff ?? [], { email: staff?.email, name: named });
				record.staff_name = listed?.name || named || 'Unassigned';
				record.staff_email = staff?.email || listed?.email || '';
				record.customer_first = customer?.first || heard[0] || '';
				record.customer_last = customer?.last || heard.slice(1).join(' ') || (customer?.first || heard[0] ? '' : (call.from ?? ''));
			}
			const total = totals(analysis);
			record.earned = total.earned;
			record.possible = total.possible;
			record.percent = total.percent;
			record.appointment_set = analysis.appointment_set;
			record.status = 'scored';
			if (!practice && !record.practice_code) await this.givePracticeCode(config, record);
			this.store(record);
			await this.shareWithDealer(config, record);
			if (deliver) await this.deliver(config, record);
			await this.ctx.storage.delete(attemptsKey);
			return record;
		} catch (error) {
			const attempts = ((await this.ctx.storage.get<number>(attemptsKey)) ?? 0) + 1;
			console.error(`call coach ${config.location_id} call ${call.id} attempt ${attempts}: ${errorText(error)}`);
			if (record.status === 'scored') {
				await this.ctx.storage.put(attemptsKey, attempts);
				return record;
			}
			if (attempts < MAX_ATTEMPTS && !forced) {
				await this.ctx.storage.put(attemptsKey, attempts);
				return undefined;
			}
			await this.ctx.storage.delete(attemptsKey);
			record.status = 'error';
			record.skip_reason = errorText(error).slice(0, 300);
			this.store(record);
			return record;
		}
	}

	/**
	 * Who took the call: the user HighLevel assigned the call to; else, for calls it leaves unassigned (phone tree
	 * calls), the user whose name matches the one the staff member gave on the call; else the user the contact is assigned to.
	 */
	private async staff(config: DealerConfig, call: CallMessage, nameHeard: string, contactOwner: string): Promise<ghl.Person | undefined> {
		try {
			if (call.userId) return await ghl.user(config, call.userId);
			const named = ghl.userNamed(await ghl.users(config), nameHeard);
			return named ?? (contactOwner ? await ghl.user(config, contactOwner) : undefined);
		} catch {
			return undefined;
		}
	}

	/** Retries a note or email that failed after the call was scored, up to the attempt limit. */
	private async finishDeliveries(config: DealerConfig, calls: CallMessage[]): Promise<void> {
		for (const call of calls) {
			const record = this.stored(call.id);
			if (!record || record.status !== 'scored') continue;
			const noteDue = !record.delivery.note_added && Boolean(record.contact_id);
			const emailDue = !record.delivery.email_sent && config.send_emails && Boolean(record.staff_email || managersFor(config, record)[0]);
			if (!noteDue && !emailDue) continue;
			const attemptsKey = ATTEMPTS_PREFIX + call.id;
			const attempts = (await this.ctx.storage.get<number>(attemptsKey)) ?? 0;
			if (attempts >= MAX_ATTEMPTS) continue;
			try {
				await this.deliver(config, record);
				await this.ctx.storage.delete(attemptsKey);
			} catch (error) {
				await this.ctx.storage.put(attemptsKey, attempts + 1);
				console.error(`call coach ${config.location_id} delivery ${call.id}: ${errorText(error)}`);
			}
		}
	}

	/** Gives the caller's own dealership its copy of a practice call, so the call shows on that dealership's dashboard. */
	private async shareWithDealer(config: DealerConfig, record: CallRecord): Promise<void> {
		const home = record.practice?.dealer;
		if (!home) return;
		await this.env.DEALER_COACH.get(this.env.DEALER_COACH.idFromName(home.location_id)).addPractice(record, config.location_id);
	}

	/** Each step is recorded as it succeeds, so a retry never repeats a note or an email. */
	private async deliver(config: DealerConfig, record: CallRecord): Promise<void> {
		const base = this.env.COACH_BASE_URL;
		if (!record.delivery.note_added && record.contact_id) {
			await ghl.addNote(config, record.contact_id, noteBody(record, base, config));
			record.delivery.note_added = true;
			this.store(record);
		}
		if (!record.delivery.email_sent && config.send_emails) {
			const managers = managersFor(config, record);
			const to = record.staff_email || managers[0];
			if (to) {
				const [first, ...rest] = record.staff_email ? record.staff_name.split(' ') : [];
				const contactId = await ghl.contactForEmail(config, to, first ?? '', rest.join(' '));
				const now = this.localParts(config, new Date());
				const email = coachingEmail(record, base, record.practice?.dealer ?? config, `${usDate(now.date)} ${now.time}`, practiceLines(this.env.COACH_PRACTICE_LINES)[0] ?? '');
				await ghl.sendEmail(config, contactId, email.subject, email.html, managers.filter(m => m !== to.toLowerCase()));
				record.delivery.email_sent = true;
				this.store(record);
			}
		}
	}

	/** Once a day, at or after 7 AM dealership time, managers get yesterday's summaries. */
	private async digest(config: DealerConfig): Promise<void> {
		const now = new Date();
		const local = this.localParts(config, now);
		if (local.hour < DIGEST_HOUR || (await this.ctx.storage.get<string>(DIGEST_KEY)) === local.date) return;
		const yesterday = this.localParts(config, new Date(now.getTime() - 24 * 60 * 60 * 1000)).date;
		const records = this.scoredOn(yesterday)
			.filter(record => !record.practice)
			.map(record => attributed(config, record));
		const [to, ...cc] = config.managers;
		if (to && config.send_emails && records.length > 0) {
			const email = digestEmail(yesterday, records, this.env.COACH_BASE_URL, config);
			await ghl.sendEmail(config, await ghl.contactForEmail(config, to, '', ''), email.subject, email.html, cc);
		}
		await this.ctx.storage.put(DIGEST_KEY, local.date);
	}
}
