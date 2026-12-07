/**
 * Setup inside a new dealer's own sub-account, once it exists: the Dealership Sales Calendar with its reminders, each
 * lead-taking rep's hours, and staff contacts tagged so the dealer's AI never treats them as shoppers. These calls need
 * a token for that sub-account (its own Private Integration token).
 */
import { HighLevelError } from '../highlevel';
import { request } from './agency';
import { openHours, scheduleRules, type WeekHours } from './hours';
import type { Person } from './signup';

const CALENDARS_VERSION = '2021-04-15';
const CONTACTS_VERSION = '2021-07-28';

export const CALENDAR_NAME = 'Dealership Sales Calendar';
/** Staff contacts in the dealer's sub-account: kept out of every AI and lead workflow. */
export const STAFF_TAGS = ['staff', 'stop bot', 'ai off'];

export interface LocationAuth {
	token: string;
	location_id: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Confirms the token belongs to this sub-account. */
export async function checkLocation(auth: LocationAuth): Promise<string> {
	const result = await request(auth.token, 'GET', `/locations/${auth.location_id}`);
	const loc = isRecord(result) && isRecord(result.location) ? result.location : {};
	const id = str(loc.id) || str(loc._id);
	if (id && id !== auth.location_id) throw new HighLevelError(403, 'That token belongs to a different sub-account.');
	return str(loc.name);
}

export interface CalendarPlan {
	dealership: string;
	address: string;
	hours: WeekHours;
	/** HighLevel user ids of the reps who take leads, in round robin order. */
	user_ids: string[];
}

/** Calendars in the sub-account with this name, so a second run reuses the first one. */
async function findCalendar(auth: LocationAuth, name: string): Promise<string> {
	const result = await request(auth.token, 'GET', `/calendars/?${new URLSearchParams({ locationId: auth.location_id })}`, undefined, CALENDARS_VERSION);
	const list = isRecord(result) && Array.isArray(result.calendars) ? result.calendars.filter(isRecord) : [];
	return str(list.find(c => str(c.name) === name)?.id);
}

/**
 * Creates the round robin "Dealership Sales Calendar": the dealership's hours, the store as the meeting place, sticky
 * contact off (so the AI can offer every rep's open times), rescheduling allowed. Returns the calendar id.
 */
export async function createCalendar(auth: LocationAuth, plan: CalendarPlan): Promise<string> {
	const existing = await findCalendar(auth, CALENDAR_NAME);
	if (existing) return existing;
	const place = [{ kind: 'physical', location: plan.address }];
	const result = await request(
		auth.token,
		'POST',
		'/calendars/',
		{
			locationId: auth.location_id,
			name: CALENDAR_NAME,
			description: `Sales appointments at ${plan.dealership}.`,
			calendarType: 'round_robin',
			eventType: 'RoundRobin_OptimizeForAvailability',
			widgetType: 'default',
			teamMembers: plan.user_ids.map(userId => ({ userId, priority: 0.5, locationConfigurations: place })),
			locationConfigurations: place,
			openHours: openHours(plan.hours),
			slotDuration: 60,
			slotDurationUnit: 'mins',
			slotInterval: 30,
			slotIntervalUnit: 'mins',
			appointmentPerSlot: 1,
			allowBookingAfter: 0,
			allowBookingFor: 30,
			allowBookingForUnit: 'days',
			stickyContact: false,
			autoConfirm: true,
			allowReschedule: true,
			allowCancellation: true,
			shouldAssignContactToTeamMember: true,
			isActive: true
		},
		CALENDARS_VERSION
	);
	const calendar = isRecord(result) && isRecord(result.calendar) ? result.calendar : {};
	const id = str(calendar.id);
	if (!id) throw new HighLevelError(502, 'HighLevel created no calendar id');
	return id;
}

/** A rep's own working hours on the calendar (their availability schedule). */
export const createSchedule = (auth: LocationAuth, calendarId: string, userId: string, name: string, timezone: string, hours: WeekHours): Promise<unknown> =>
	request(
		auth.token,
		'POST',
		'/calendars/schedules',
		{ locationId: auth.location_id, name: `${name} working hours`, timezone, userId, calendarIds: [calendarId], rules: scheduleRules(hours) },
		CALENDARS_VERSION
	);

export const mapLink = (address: string): string => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

const WHEN = '{{appointment.day_of_week}}, {{appointment.only_start_date}} at {{appointment.only_start_time}}';
const REP = '{{appointment.user.name}} at {{appointment.user.phone}} or {{appointment.user.email}}';

interface Reminder {
	receiverType: 'contact' | 'guest' | 'assignedUser';
	channel: 'email' | 'sms';
	beforeTime: Array<{ timeOffset: number; unit: 'hours' }>;
	subject?: string;
	body: string;
	fromName: string;
}

const hoursBefore = (...offsets: number[]): Reminder['beforeTime'] => offsets.map(timeOffset => ({ timeOffset, unit: 'hours' }));

/**
 * The appointment reminders: email 24 and 2 hours before, text 2 hours and 1 hour before, to the customer, any guests
 * and the rep who owns the contact. Each one names the time, links the store on a map and says who to reach.
 */
export function reminders(dealership: string, address: string): Reminder[] {
	const map = mapLink(address);
	const customerEmail = (greeting: string): string =>
		`<p>${greeting}</p>
<p>We look forward to seeing you at <b>${dealership}</b> on <b>${WHEN}</b>.</p>
<p>📍 <a href="${map}">${address}</a> (tap for directions)</p>
<p>If you have any questions please reach out to ${REP}.</p>
<p>Need a different time? <a href="{{appointment.reschedule_link}}">Reschedule your appointment here</a>.</p>
<p>See you soon!<br>The ${dealership} team</p>`;
	const customerText = (greeting: string): string =>
		`${greeting} we look forward to seeing you at ${dealership} ${WHEN}. Directions: ${map} Questions? Reach ${REP}.`;
	const repEmail = `<p>Hi {{appointment.user.first_name}},</p>
<p>Heads up: <b>{{contact.name}}</b> is coming in to see you at ${dealership} on <b>${WHEN}</b>.</p>
<p>Customer phone: {{contact.phone}}<br>Customer email: {{contact.email}}</p>
<p>📍 <a href="${map}">${address}</a></p>
<p>Have everything ready and make it a great visit.</p>`;
	const repText = `Reminder: {{contact.name}} has an appointment with you at ${dealership} ${WHEN}. Customer phone {{contact.phone}}.`;
	const subject = `See you ${'{{appointment.day_of_week}}'} at ${dealership}`;
	return [
		{ receiverType: 'contact', channel: 'email', beforeTime: hoursBefore(24, 2), subject, body: customerEmail('Hi {{contact.first_name}},'), fromName: dealership },
		{ receiverType: 'guest', channel: 'email', beforeTime: hoursBefore(24, 2), subject, body: customerEmail('Hi there,'), fromName: dealership },
		{ receiverType: 'assignedUser', channel: 'email', beforeTime: hoursBefore(24, 2), subject: `Appointment: {{contact.name}} ${WHEN}`, body: repEmail, fromName: dealership },
		{ receiverType: 'contact', channel: 'sms', beforeTime: hoursBefore(2, 1), body: customerText('Hi {{contact.first_name}},'), fromName: dealership },
		{ receiverType: 'guest', channel: 'sms', beforeTime: hoursBefore(2, 1), body: customerText('Hi,'), fromName: dealership },
		{ receiverType: 'assignedUser', channel: 'sms', beforeTime: hoursBefore(2, 1), body: repText, fromName: dealership }
	];
}

export const createReminders = (auth: LocationAuth, calendarId: string, dealership: string, address: string): Promise<unknown> =>
	request(
		auth.token,
		'POST',
		`/calendars/${calendarId}/notifications`,
		reminders(dealership, address).map(r => ({ ...r, notificationType: 'reminder', isActive: true })),
		CALENDARS_VERSION
	);

/** Creates or updates a staff member's contact in the dealer's sub-account with the staff tags. Returns its id. */
export async function tagStaffContact(auth: LocationAuth, person: Person): Promise<string> {
	const result = await request(
		auth.token,
		'POST',
		'/contacts/upsert',
		{
			locationId: auth.location_id,
			firstName: person.first,
			lastName: person.last,
			email: person.email,
			...(person.phone.startsWith('+') ? { phone: person.phone } : {}),
			source: 'Rockstar onboarding (staff)',
			tags: STAFF_TAGS
		},
		CONTACTS_VERSION
	);
	const id = isRecord(result) && isRecord(result.contact) ? str(result.contact.id) : '';
	if (!id) throw new HighLevelError(502, 'HighLevel upsert returned no contact id');
	return id;
}
