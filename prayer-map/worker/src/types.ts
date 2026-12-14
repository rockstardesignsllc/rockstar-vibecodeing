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

export const PLACE_KINDS = ['state', 'county', 'city'] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export const FOCUS_OPTIONS = ['Schools', 'Families', 'Leaders', 'Healing', 'Protection', 'Blessings', 'Ladies Prayer Night'] as const;
export type Focus = (typeof FOCUS_OPTIONS)[number];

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
	contactId: string;
	lastReminded: string;
}

/** What the public map gets: first name, last initial, place, focus and length. Nothing else. */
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
}

export interface PublicMap {
	active: PublicPin[];
	past: PublicPin[];
}

export type AdminAction = 'approve' | 'hide' | 'show' | 'delete';
export const ADMIN_ACTIONS: readonly AdminAction[] = ['approve', 'hide', 'show', 'delete'];
