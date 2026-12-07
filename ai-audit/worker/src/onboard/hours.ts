/**
 * Weekly opening hours for a dealership or a staff member, as the enrollment pages collect them: one open and one
 * close time per weekday, or closed. They become the dealership's calendar hours and each rep's own availability.
 */

export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface DayHours {
	/** 24-hour "HH:MM". */
	open: string;
	close: string;
}

/** A missing day is closed. */
export type WeekHours = Partial<Record<Weekday, DayHours>>;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const LABELS: Record<Weekday, string> = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };
/** HighLevel's daysOfTheWeek numbering: 0 = Sunday. */
const DAY_NUMBER: Record<Weekday, number> = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads hours sent by a page. Returns a problem instead when a day has a bad or backwards time. */
export function parseHours(value: unknown, whose: string): WeekHours | string {
	const input = isRecord(value) ? value : {};
	const hours: WeekHours = {};
	for (const day of WEEKDAYS) {
		const entry = input[day];
		if (!isRecord(entry)) continue;
		const open = typeof entry.open === 'string' ? entry.open.trim() : '';
		const close = typeof entry.close === 'string' ? entry.close.trim() : '';
		if (!open && !close) continue;
		if (!TIME.test(open) || !TIME.test(close)) return `${whose}: ${LABELS[day]} needs both an open and a close time.`;
		if (close <= open) return `${whose}: on ${LABELS[day]} the close time must be after the open time.`;
		hours[day] = { open, close };
	}
	return hours;
}

export const isOpenSomeDay = (hours: WeekHours): boolean => WEEKDAYS.some(day => hours[day]);

function twelveHour(time: string): string {
	const [h = 0, m = 0] = time.split(':').map(Number);
	const suffix = h < 12 ? 'am' : 'pm';
	const hour = h % 12 === 0 ? 12 : h % 12;
	return m ? `${hour}:${String(m).padStart(2, '0')}${suffix}` : `${hour}${suffix}`;
}

/** "Mon-Fri 8:30am-6pm, Sat 9am-5pm, Sun closed": consecutive days with the same hours are grouped. */
export function hoursText(hours: WeekHours): string {
	const groups: Array<{ days: Weekday[]; text: string }> = [];
	for (const day of WEEKDAYS) {
		const h = hours[day];
		const text = h ? `${twelveHour(h.open)}-${twelveHour(h.close)}` : 'closed';
		const last = groups[groups.length - 1];
		if (last && last.text === text) last.days.push(day);
		else groups.push({ days: [day], text });
	}
	return groups
		.map(g => {
			const first = g.days[0] ?? 'monday';
			const end = g.days[g.days.length - 1] ?? first;
			return `${LABELS[first]}${g.days.length > 1 ? `-${LABELS[end]}` : ''} ${g.text}`;
		})
		.join(', ');
}

/** A staff member's hours limited to the dealership's: a rep is never offered for a slot when the store is closed. */
export function withinHours(staff: WeekHours, dealer: WeekHours): WeekHours {
	const clipped: WeekHours = {};
	for (const day of WEEKDAYS) {
		const s = staff[day];
		const d = dealer[day];
		if (!s || !d) continue;
		const open = s.open > d.open ? s.open : d.open;
		const close = s.close < d.close ? s.close : d.close;
		if (close > open) clipped[day] = { open, close };
	}
	return clipped;
}

/** HighLevel user availability schedule rules (POST /calendars/schedules). */
export const scheduleRules = (hours: WeekHours): Array<{ type: 'wday'; day: Weekday; intervals: Array<{ from: string; to: string }> }> =>
	WEEKDAYS.flatMap(day => {
		const h = hours[day];
		return h ? [{ type: 'wday' as const, day, intervals: [{ from: h.open, to: h.close }] }] : [];
	});

/** HighLevel calendar openHours, the calendar-wide hours. */
export const openHours = (
	hours: WeekHours
): Array<{ daysOfTheWeek: number[]; hours: Array<{ openHour: number; openMinute: number; closeHour: number; closeMinute: number }> }> =>
	WEEKDAYS.flatMap(day => {
		const h = hours[day];
		if (!h) return [];
		const [openHour = 0, openMinute = 0] = h.open.split(':').map(Number);
		const [closeHour = 0, closeMinute = 0] = h.close.split(':').map(Number);
		return [{ daysOfTheWeek: [DAY_NUMBER[day]], hours: [{ openHour, openMinute, closeHour, closeMinute }] }];
	});
