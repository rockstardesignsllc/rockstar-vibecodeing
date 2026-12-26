import type { PrayerMap } from './store';

export interface Env {
	/** Every pin on the map (one instance, named "main"). */
	PRAYER_MAP: DurableObjectNamespace<PrayerMap>;
	/** New pins per visitor IP, per minute. */
	SUBMIT_LIMITER: RateLimit;
	/** The church's HighLevel sub-account. */
	HIGHLEVEL_LOCATION_ID: string;
	/** Private Integration token for the church sub-account (contacts and conversations scopes). */
	HIGHLEVEL_TOKEN?: string;
	/** Key for the moderation page that Mat and Dara open from the HighLevel sidebar. */
	ADMIN_KEY?: string;
	/** Comma separated HighLevel contact ids that get an email when a pin is held for review. */
	MODERATOR_CONTACT_IDS?: string;
	/** The public page that holds the map, used in reminder emails. */
	MAP_PAGE_URL: string;
}

export const PLACE_KINDS = ['state', 'county', 'city', 'community'] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export const FOCUS_OPTIONS = ['Schools', 'Families', 'Leaders', 'Healing', 'Protection', 'Blessings', 'Ladies Prayer Night'] as const;
export type Focus = (typeof FOCUS_OPTIONS)[number];

/** After Ladies Prayer Night (7 AM Central, Dec 30 2026) new signups can't pick it. Pins that already have it keep it. */
export const LADIES_PRAYER_NIGHT_RETIRES_AT = Date.parse('2026-12-30T13:00:00Z');
export const isRetiredFocus = (focus: Focus, now: number): boolean => focus === 'Ladies Prayer Night' && now >= LADIES_PRAYER_NIGHT_RETIRES_AT;

/**
 * Ladies Prayer Night pins: always one commitment from 12:01 AM Central Dec 29 to 6 AM Central Dec 30 2026, never emailed.
 * They were hidden until the night, then opened early on Dec 26 (`showsAt`), so signups appear on the map right away.
 */
export const LADIES_NIGHT = {
	startsAt: Date.parse('2026-12-29T06:01:00Z'),
	showsAt: Date.parse('2026-12-26T06:00:00Z'),
	endsAt: Date.parse('2026-12-30T12:00:00Z')
} as const;
export const isLadiesNight = (focus: readonly Focus[]): boolean => focus.includes('Ladies Prayer Night');

/** Commitment lengths in days: 1 day, 1 week, 1 month. */
export const DURATIONS = [1, 7, 31] as const;
export type Duration = (typeof DURATIONS)[number];

export type PinStatus = 'live' | 'held' | 'hidden';

/** A validated signup, ready to store. */
export interface NewPin {
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	kind: PlaceKind;
	state: string;
	place: string;
	label: string;
	x: number;
	y: number;
	focus: Focus[];
	days: Duration;
	reminders: boolean;
	status: PinStatus;
	heldReason: string;
}

/** Everything stored about a pin. Only the moderation page and HighLevel see the private fields. */
export interface PinRecord extends NewPin {
	id: string;
	createdAt: number;
	endsAt: number;
	/** When the pin first appears on the public map. */
	showsAt: number;
	contactId: string;
	lastReminded: string;
	/** True once the "you finished" email has gone out (or the pin ended without one). */
	wrapped: boolean;
}

/** A "community" pin covers this many miles around its ZIP code. */
export const COMMUNITY_RADIUS_MILES = 5;

/** What the public map gets: initials, place, focus and length. Nothing else. */
export interface PublicPin {
	id: string;
	name: string;
	kind: PlaceKind;
	state: string;
	label: string;
	x: number;
	y: number;
	focus: Focus[];
	days: Duration;
	createdAt: number;
	endsAt: number;
	/** Days this person tapped "I prayed today". Never more than the commitment's days. */
	prayedDays: number;
}

/** The page's "last month" blurb: a finished calendar month in Central time. */
export interface MonthStats {
	/** "December 2026" */
	label: string;
	/** People who had a live commitment running at any point that month. */
	people: number;
	/** "I prayed today" taps dated that month. */
	prayers: number;
	places: number;
	states: number;
}

export interface PublicMap {
	active: PublicPin[];
	past: PublicPin[];
	/** Null until a finished month has prayer on it. */
	lastMonth: MonthStats | null;
}

/** What a prayer tap answers for one pin. */
export interface PrayedResult {
	id: string;
	label: string;
	day: number;
	days: Duration;
	prayedDays: number;
	/** False when today was already counted. */
	counted: boolean;
}

export type AdminAction = 'approve' | 'hide' | 'show' | 'delete';
export const ADMIN_ACTIONS: readonly AdminAction[] = ['approve', 'hide', 'show', 'delete'];
