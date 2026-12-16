/** Dates and hours in Central time, the church's clock. */
const ZONE = 'America/Chicago';
const HOUR_MS = 60 * 60 * 1000;

/** "2026-12-14" */
export const centralDate = (ms: number): string => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(ms);

export const centralHour = (ms: number): number =>
	Number(new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hour: 'numeric', hourCycle: 'h23' }).format(ms));

/** Midnight Central on the first of a month (month is 1 to 12, and 13 rolls into the next year). */
function monthStart(year: number, month: number): number {
	const guess = Date.UTC(year, month - 1, 1, 6);
	return centralHour(guess) === 1 ? guess - HOUR_MS : guess;
}

export interface CentralMonth {
	/** "December 2026" */
	label: string;
	/** "2026-12-01" */
	firstDate: string;
	/** "2026-12-31" */
	lastDate: string;
	startMs: number;
	/** Midnight Central on the first of the next month. */
	endMs: number;
}

/** The calendar month before the one `now` falls in. */
export function previousMonth(now: number): CentralMonth {
	const [yearText, monthText] = centralDate(now).split('-');
	const thisYear = Number(yearText);
	const thisMonth = Number(monthText);
	const year = thisMonth === 1 ? thisYear - 1 : thisYear;
	const month = thisMonth === 1 ? 12 : thisMonth - 1;
	const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
	const pad = (n: number): string => String(n).padStart(2, '0');
	return {
		label: new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(Date.UTC(year, month - 1, 15)),
		firstDate: `${year}-${pad(month)}-01`,
		lastDate: `${year}-${pad(month)}-${pad(lastDay)}`,
		startMs: monthStart(year, month),
		endMs: monthStart(thisYear, thisMonth)
	};
}
