import { DurableObject } from 'cloudflare:workers';
import type { CentralMonth } from './central';
import { scheduleFor } from './schedule';
import { LADIES_NIGHT, isLadiesNight } from './types';
import type { AdminAction, Env, Focus, MonthStats, NewPin, PinRecord, PinStatus, PlaceKind, PrayedResult, PublicMap, PublicPin, Duration } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
/** How many finished commitments the public "Past prayers" list shows. */
const PAST_LIMIT = 1000;
/** A prayer tap still counts this long after a commitment ends, for the last morning's email. */
const PRAYED_GRACE_MS = DAY_MS;
/** Running commitments one email or phone may hold at once, so nobody can flood the map. */
export const ACTIVE_PER_PERSON = 10;

type Row = {
	id: string;
	created_at: number;
	ends_at: number;
	first_name: string;
	last_name: string;
	email: string;
	phone: string;
	kind: string;
	state: string;
	place: string;
	label: string;
	x: number;
	y: number;
	focus: string;
	days: number;
	reminders: number;
	status: string;
	held_reason: string;
	contact_id: string;
	last_reminded: string;
	wrapped: number;
	shows_at: number;
};

const toRecord = (row: Row): PinRecord => ({
	id: row.id,
	createdAt: row.created_at,
	endsAt: row.ends_at,
	showsAt: row.shows_at,
	firstName: row.first_name,
	lastName: row.last_name,
	email: row.email,
	phone: row.phone,
	kind: row.kind as PlaceKind,
	state: row.state,
	place: row.place,
	label: row.label,
	x: row.x,
	y: row.y,
	focus: JSON.parse(row.focus) as Focus[],
	days: row.days as Duration,
	reminders: row.reminders === 1,
	status: row.status as PinStatus,
	heldReason: row.held_reason,
	contactId: row.contact_id,
	lastReminded: row.last_reminded,
	wrapped: row.wrapped === 1
});

/** Which day of the commitment `now` falls on, from 1 up to its length. */
export const dayOf = (pin: PinRecord, now: number): number => Math.min(pin.days, Math.max(1, Math.floor((now - pin.createdAt) / DAY_MS) + 1));

/** "MK": first and last initial, the only name the public map ever shows. */
export const publicName = (firstName: string, lastName: string): string =>
	[firstName, lastName].map((part) => part.trim().charAt(0).toUpperCase()).join('');

export const toPublic = (pin: PinRecord, prayedDays = 0): PublicPin => ({
	id: pin.id,
	name: publicName(pin.firstName, pin.lastName),
	kind: pin.kind,
	state: pin.state,
	label: pin.label,
	x: pin.x,
	y: pin.y,
	focus: pin.focus,
	days: pin.days,
	createdAt: pin.createdAt,
	endsAt: pin.endsAt,
	prayedDays: Math.min(pin.days, prayedDays)
});

/** Every pin on the map, in one SQLite backed instance. */
export class PrayerMap extends DurableObject<Env> {
	private readonly sql: SqlStorage;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		this.sql = ctx.storage.sql;
		this.sql.exec(`CREATE TABLE IF NOT EXISTS pins (
			id TEXT PRIMARY KEY,
			created_at INTEGER NOT NULL,
			ends_at INTEGER NOT NULL,
			first_name TEXT NOT NULL,
			last_name TEXT NOT NULL,
			email TEXT NOT NULL,
			phone TEXT NOT NULL,
			kind TEXT NOT NULL,
			state TEXT NOT NULL,
			place TEXT NOT NULL,
			label TEXT NOT NULL,
			x REAL NOT NULL,
			y REAL NOT NULL,
			focus TEXT NOT NULL,
			days INTEGER NOT NULL,
			reminders INTEGER NOT NULL,
			status TEXT NOT NULL,
			held_reason TEXT NOT NULL DEFAULT '',
			contact_id TEXT NOT NULL DEFAULT '',
			last_reminded TEXT NOT NULL DEFAULT ''
		)`);
		this.sql.exec('CREATE INDEX IF NOT EXISTS pins_ends ON pins (status, ends_at)');
		const columns = this.sql.exec<{ name: string }>('PRAGMA table_info(pins)').toArray();
		if (!columns.some((column) => column.name === 'wrapped')) {
			this.sql.exec('ALTER TABLE pins ADD COLUMN wrapped INTEGER NOT NULL DEFAULT 0');
			this.sql.exec('UPDATE pins SET wrapped = 1 WHERE ends_at <= ?', Date.now());
		}
		if (!columns.some((column) => column.name === 'shows_at')) this.sql.exec('ALTER TABLE pins ADD COLUMN shows_at INTEGER NOT NULL DEFAULT 0');
		this.sql.exec(
			`UPDATE pins SET created_at = ?, ends_at = ?, shows_at = ?, days = 1, reminders = 0, wrapped = 1
			 WHERE focus LIKE '%Ladies Prayer Night%' AND (created_at != ? OR ends_at != ? OR shows_at != ?)`,
			LADIES_NIGHT.startsAt, LADIES_NIGHT.endsAt, LADIES_NIGHT.showsAt, LADIES_NIGHT.startsAt, LADIES_NIGHT.endsAt, LADIES_NIGHT.showsAt
		);
		this.sql.exec(`CREATE TABLE IF NOT EXISTS prayed (
			pin_id TEXT NOT NULL,
			date TEXT NOT NULL,
			at INTEGER NOT NULL,
			PRIMARY KEY (pin_id, date)
		)`);
		this.sql.exec('CREATE INDEX IF NOT EXISTS prayed_date ON prayed (date)');
	}

	/** Days prayed, per pin id. */
	private prayedCounts(): Map<string, number> {
		const counts = new Map<string, number>();
		for (const row of this.sql.exec<{ pin_id: string; n: number }>('SELECT pin_id, COUNT(*) AS n FROM prayed GROUP BY pin_id')) counts.set(row.pin_id, row.n);
		return counts;
	}

	private prayedFor(id: string): number {
		return this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM prayed WHERE pin_id = ?', id).one().n;
	}

	private rows(query: string, ...bindings: Array<string | number>): PinRecord[] {
		return this.sql.exec<Row>(query, ...bindings).toArray().map(toRecord);
	}

	add(pin: NewPin): PinRecord {
		const id = crypto.randomUUID();
		const { createdAt, endsAt, showsAt } = scheduleFor(pin, Date.now());
		this.sql.exec(
			`INSERT INTO pins (id, created_at, ends_at, shows_at, wrapped, first_name, last_name, email, phone, kind, state, place, label, x, y, focus, days, reminders, status, held_reason)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			id, createdAt, endsAt, showsAt, isLadiesNight(pin.focus) ? 1 : 0, pin.firstName, pin.lastName, pin.email, pin.phone, pin.kind, pin.state, pin.place, pin.label,
			pin.x, pin.y, JSON.stringify(pin.focus), pin.days, pin.reminders ? 1 : 0, pin.status, pin.heldReason
		);
		const [record] = this.rows('SELECT * FROM pins WHERE id = ?', id);
		if (!record) throw new Error('Pin was not saved');
		return record;
	}

	/** Pins still running (live or waiting for review) for this email or phone. */
	activeFor(email: string, phone: string): number {
		const row = this.sql
			.exec<{ n: number }>("SELECT COUNT(*) AS n FROM pins WHERE status != 'hidden' AND ends_at > ? AND (email = ? OR phone = ?)", Date.now(), email, phone)
			.one();
		return row.n;
	}

	setContact(id: string, contactId: string): void {
		this.sql.exec('UPDATE pins SET contact_id = ? WHERE id = ?', contactId, id);
	}

	/** Live pins still within their commitment, the most recent finished ones, and last month's totals. */
	publicMap(month: CentralMonth): PublicMap {
		const now = Date.now();
		const counts = this.prayedCounts();
		const withPrayer = (pin: PinRecord): PublicPin => toPublic(pin, counts.get(pin.id) ?? 0);
		return {
			active: this.rows("SELECT * FROM pins WHERE status = 'live' AND shows_at <= ? AND ends_at > ? ORDER BY created_at DESC", now, now).map(withPrayer),
			past: this.rows("SELECT * FROM pins WHERE status = 'live' AND ends_at <= ? ORDER BY ends_at DESC LIMIT ?", now, PAST_LIMIT).map(withPrayer),
			lastMonth: this.monthStats(month)
		};
	}

	/** Who prayed over what during one finished month. Null when nobody did. */
	private monthStats(month: CentralMonth): MonthStats | null {
		const committed = this.sql
			.exec<{ people: number; places: number; states: number }>(
				`SELECT COUNT(DISTINCT lower(email)) AS people, COUNT(DISTINCT kind || '|' || state || '|' || place) AS places, COUNT(DISTINCT state) AS states
				 FROM pins WHERE status = 'live' AND created_at < ? AND ends_at > ?`,
				month.endMs,
				month.startMs
			)
			.one();
		const { prayers } = this.sql
			.exec<{ prayers: number }>(
				"SELECT COUNT(*) AS prayers FROM prayed JOIN pins ON pins.id = prayed.pin_id WHERE pins.status = 'live' AND prayed.date >= ? AND prayed.date <= ?",
				month.firstDate,
				month.lastDate
			)
			.one();
		if (committed.people === 0 && prayers === 0) return null;
		return { label: month.label, people: committed.people, prayers, places: committed.places, states: committed.states };
	}

	/** Counts today's prayer for each live pin that's still running (or just finished). Once per pin per Central date. */
	recordPrayer(ids: string[], today: string): PrayedResult[] {
		const now = Date.now();
		const results: PrayedResult[] = [];
		for (const id of ids) {
			const [pin] = this.rows("SELECT * FROM pins WHERE id = ? AND status = 'live'", id);
			if (!pin || now > pin.endsAt + PRAYED_GRACE_MS) continue;
			const counted = this.sql.exec('INSERT OR IGNORE INTO prayed (pin_id, date, at) VALUES (?, ?, ?)', id, today, now).rowsWritten > 0;
			results.push({ id, label: pin.label, day: dayOf(pin, now), days: pin.days, prayedDays: Math.min(pin.days, this.prayedFor(id)), counted });
		}
		return results;
	}

	/** Live pins that finished and haven't had their wrap up email, with the days each one prayed. */
	dueWrapUps(): Array<{ pin: PinRecord; prayedDays: number }> {
		return this.rows("SELECT * FROM pins WHERE status = 'live' AND ends_at <= ? AND wrapped = 0 AND contact_id != '' ORDER BY ends_at", Date.now()).map((pin) => ({
			pin,
			prayedDays: Math.min(pin.days, this.prayedFor(pin.id))
		}));
	}

	markWrapped(ids: string[]): void {
		for (const id of ids) this.sql.exec('UPDATE pins SET wrapped = 1 WHERE id = ?', id);
	}

	/** Every pin, newest first, for the moderation page. */
	all(): PinRecord[] {
		return this.rows('SELECT * FROM pins ORDER BY created_at DESC');
	}

	moderate(id: string, action: AdminAction): boolean {
		if (action === 'delete') {
			this.sql.exec('DELETE FROM prayed WHERE pin_id = ?', id);
			return this.sql.exec('DELETE FROM pins WHERE id = ?', id).rowsWritten > 0;
		}
		const status: PinStatus = action === 'hide' ? 'hidden' : 'live';
		return this.sql.exec('UPDATE pins SET status = ? WHERE id = ?', status, id).rowsWritten > 0;
	}

	/** Live pins that asked for a daily reminder, are still running, and haven't had one on this Central date. */
	dueReminders(today: string): PinRecord[] {
		return this.rows(
			"SELECT * FROM pins WHERE status = 'live' AND reminders = 1 AND ends_at > ? AND last_reminded != ? AND contact_id != '' ORDER BY created_at",
			Date.now(),
			today
		);
	}

	markReminded(ids: string[], today: string): void {
		for (const id of ids) this.sql.exec('UPDATE pins SET last_reminded = ? WHERE id = ?', today, id);
	}
}
