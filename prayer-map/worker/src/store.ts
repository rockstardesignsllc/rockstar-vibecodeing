import { DurableObject } from 'cloudflare:workers';
import type { AdminAction, Env, Focus, NewPin, PinRecord, PinStatus, PlaceKind, PublicMap, PublicPin, Duration } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
/** How many finished commitments the public "Past prayers" list shows. */
const PAST_LIMIT = 1000;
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
};

const toRecord = (row: Row): PinRecord => ({
	id: row.id,
	createdAt: row.created_at,
	endsAt: row.ends_at,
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
	lastReminded: row.last_reminded
});

/** "MK": first and last initial, the only name the public map ever shows. */
export const publicName = (firstName: string, lastName: string): string =>
	[firstName, lastName].map((part) => part.trim().charAt(0).toUpperCase()).join('');

export const toPublic = (pin: PinRecord): PublicPin => ({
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
	endsAt: pin.endsAt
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
	}

	private rows(query: string, ...bindings: Array<string | number>): PinRecord[] {
		return this.sql.exec<Row>(query, ...bindings).toArray().map(toRecord);
	}

	add(pin: NewPin): PinRecord {
		const now = Date.now();
		const id = crypto.randomUUID();
		this.sql.exec(
			`INSERT INTO pins (id, created_at, ends_at, first_name, last_name, email, phone, kind, state, place, label, x, y, focus, days, reminders, status, held_reason)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			id, now, now + pin.days * DAY_MS, pin.firstName, pin.lastName, pin.email, pin.phone, pin.kind, pin.state, pin.place, pin.label,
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

	/** Live pins still within their commitment, and the most recent finished ones. */
	publicMap(): PublicMap {
		const now = Date.now();
		return {
			active: this.rows("SELECT * FROM pins WHERE status = 'live' AND ends_at > ? ORDER BY created_at DESC", now).map(toPublic),
			past: this.rows("SELECT * FROM pins WHERE status = 'live' AND ends_at <= ? ORDER BY ends_at DESC LIMIT ?", now, PAST_LIMIT).map(toPublic)
		};
	}

	/** Every pin, newest first, for the moderation page. */
	all(): PinRecord[] {
		return this.rows('SELECT * FROM pins ORDER BY created_at DESC');
	}

	moderate(id: string, action: AdminAction): boolean {
		if (action === 'delete') return this.sql.exec('DELETE FROM pins WHERE id = ?', id).rowsWritten > 0;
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
