/**
 * The live lead source report: one month of a dealership's leads, grouped by where they came from.
 *
 * "opportunities" dealerships count opportunities created in their lead pipeline: sold (a sold/delivered stage or status
 * Won), lost (a lost stage or status Lost/Abandoned) and still open. "contacts" dealerships don't move deals through a
 * pipeline yet, so they count new contacts instead. Either way a blank Source falls back to HighLevel's own first
 * attribution (Facebook, Instagram, website chat, hand-entered), and list uploads are left out because they aren't leads.
 */
import * as ghl from '../coach/ghl';
import type { DealerConfig } from '../coach/types';
import { confirmedSales, type RexContact } from './sold';

const PAGE_SIZE = 500;
const MAX_PAGES = 20;
const MAX_ROWS = 12;

type Access = Pick<DealerConfig, 'token' | 'location_id'>;

export type ReportMode = 'opportunities' | 'contacts';

export interface DealerLook {
	/** Plate colour behind the dealership's logo. */
	brand: string;
	mode: ReportMode;
	/** Lead pipeline name for "opportunities" dealerships; the first pipeline named like this is used. */
	pipeline?: RegExp;
	/** One-line warning shown above the chart, for dealerships whose data can't show sales yet. */
	flag?: string;
}

export interface SourceRow {
	name: string;
	leads: number;
	sold: number;
	open: number;
	lost: number;
}

export interface LeadReport {
	dealer: string;
	logo: string;
	brand: string;
	timezone: string;
	mode: ReportMode;
	flag: string;
	month: string;
	months: string[];
	partial: boolean;
	pipeline: string;
	totals: SourceRow;
	rows: SourceRow[];
	imported: number;
	updated: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

async function request(access: Access, method: 'GET' | 'POST', path: string, body?: object): Promise<Record<string, unknown>> {
	const result = await ghl.request(access, method, path, ghl.VERSION, body);
	return isRecord(result) ? result : {};
}

/** Minutes the zone is ahead of UTC at a moment. */
function zoneOffsetMinutes(timezone: string, at: number): number {
	const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(at));
	const get = (type: string): number => Number(parts.find(p => p.type === type)?.value ?? '0');
	return Math.round((Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - at) / 60000);
}

/** The UTC instant of local midnight on the first of a month. */
function monthStart(year: number, monthIndex: number, timezone: string): number {
	const guess = Date.UTC(year, monthIndex, 1);
	return guess - zoneOffsetMinutes(timezone, guess - zoneOffsetMinutes(timezone, guess) * 60000) * 60000;
}

const monthKey = (year: number, monthIndex: number): string => `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

/** The year and zero-based month it is now in the dealership's zone. */
function localYearMonth(timezone: string, now = Date.now()): [number, number] {
	const local = new Date(now + zoneOffsetMinutes(timezone, now) * 60000);
	return [local.getUTCFullYear(), local.getUTCMonth()];
}

/** This month in the dealership's zone and the 11 before it, newest first. */
export function recentMonths(timezone: string, now = Date.now()): string[] {
	const [year, monthIndex] = localYearMonth(timezone, now);
	const months: string[] = [];
	for (let i = 0; i < 12; i++) {
		const d = new Date(Date.UTC(year, monthIndex - i, 1));
		months.push(monthKey(d.getUTCFullYear(), d.getUTCMonth()));
	}
	return months;
}

export function monthWindow(month: string, timezone: string): { start: number; end: number } {
	const y = Number(month.slice(0, 4));
	const m = Number(month.slice(5, 7));
	return { start: monthStart(y, m - 1, timezone), end: monthStart(m === 12 ? y + 1 : y, m === 12 ? 0 : m, timezone) };
}

const KNOWN: [RegExp, string][] = [
	[/capital\s*one|capitalone|capone/i, 'Capital One'],
	[/notifyleads|notify leads/i, 'Notify Leads'],
	[/upstart/i, 'Upstart'],
	[/dealer\s*car\s*search|dealercarsearch|^dcs\b/i, 'DealerCarSearch'],
	[/carfax/i, 'Carfax'],
	[/carsforsale/i, 'CarsForSale'],
	[/simp\s*social/i, 'Simp Social'],
	[/cars\.com/i, 'Cars.com'],
	[/cargurus/i, 'CarGurus'],
	[/autotrader/i, 'Autotrader'],
	[/truecar/i, 'TrueCar'],
	[/dealeromg/i, 'DealerOMG'],
	[/autolist/i, 'Autolist'],
	[/edmunds/i, 'Edmunds'],
	[/kbb|kelley/i, 'KBB'],
	[/overfuel/i, 'Overfuel website'],
	[/facebook|^fb$/i, 'Facebook'],
	[/instagram/i, 'Instagram'],
	[/website chat|chat_widget|live chat/i, 'Website Chat'],
	[/google ads|adwords/i, 'Google Ads'],
	[/phone\s*up|drive\s*by|walk[\s-]*in/i, 'Phone Up / Walk-in']
];

/** A readable source name from whatever the lead provider wrote into Source. */
export function sourceName(raw: string): string {
	const clean = raw.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
	if (!clean || /^(undefined|null|none|n\/a)$/i.test(clean)) return '';
	const known = KNOWN.find(([pattern]) => pattern.test(clean));
	if (known) return known[1];
	const host = clean.replace(/^(mail|messages|notification|notifications|secureleads|leads|anon)\./i, '');
	return host.length > 40 ? `${host.slice(0, 39)}…` : host === host.toLowerCase() ? host.charAt(0).toUpperCase() + host.slice(1) : host;
}

const MEDIUM_NAMES: Record<string, string> = { facebook: 'Facebook', instagram: 'Instagram', chat_widget: 'Website Chat', manual: 'Added by hand' };
const IMPORT_MEDIUMS = new Set(['csv_import', 'import']);

/** Source for a lead: its Source field, else HighLevel's first attribution, else "No source". Null means a list upload. */
function leadSource(source: string, medium: string): string | null {
	const named = sourceName(source);
	if (named) return named;
	const m = medium.toLowerCase();
	if (IMPORT_MEDIUMS.has(m)) return null;
	return MEDIUM_NAMES[m] ?? 'No source';
}

interface Tally {
	rows: Map<string, SourceRow>;
	imported: number;
}

function add(tally: Tally, name: string | null, outcome: 'sold' | 'open' | 'lost'): void {
	if (name === null) {
		tally.imported++;
		return;
	}
	const row = tally.rows.get(name) ?? { name, leads: 0, sold: 0, open: 0, lost: 0 };
	row.leads++;
	row[outcome]++;
	tally.rows.set(name, row);
}

interface Pipeline {
	id: string;
	name: string;
	sold: Set<string>;
	lost: Set<string>;
}

async function leadPipeline(access: Access, pattern: RegExp | undefined): Promise<Pipeline | null> {
	const result = await request(access, 'GET', `/opportunities/pipelines?locationId=${encodeURIComponent(access.location_id)}`);
	const pipelines = list(result.pipelines).filter(isRecord);
	const chosen = pipelines.find(p => (pattern ?? /^leads$/i).test(str(p.name))) ?? pipelines.find(p => /lead/i.test(str(p.name))) ?? pipelines[0];
	if (!chosen) return null;
	const stages = list(chosen.stages).filter(isRecord);
	const ids = (pattern: RegExp): Set<string> => new Set(stages.filter(s => pattern.test(str(s.name))).map(s => str(s.id)));
	return { id: str(chosen.id), name: str(chosen.name), sold: ids(/sold|deliver/i), lost: ids(/lost|dead|declin/i) };
}

const firstMedium = (opportunity: Record<string, unknown>): string => {
	const attributions = list(opportunity.attributions).filter(isRecord);
	return str((attributions.find(a => a.isFirst === true) ?? attributions[0])?.medium);
};

async function countOpportunities(access: Access, pipeline: Pipeline, window: { start: number; end: number }, tally: Tally): Promise<void> {
	const confirmed = new Set(confirmedSales(access.location_id).map(sale => sale.opportunityId));
	let after: unknown[] | undefined;
	for (let page = 0; page < MAX_PAGES; page++) {
		const result = await request(access, 'POST', '/opportunities/search', {
			locationId: access.location_id,
			limit: PAGE_SIZE,
			filters: [
				{ field: 'pipeline_id', operator: 'eq', value: pipeline.id },
				{ field: 'date_added', operator: 'range', value: { gte: new Date(window.start).toISOString(), lt: new Date(window.end).toISOString() } }
			],
			sort: [{ field: 'date_added', direction: 'asc' }],
			...(after ? { searchAfter: after } : {})
		});
		const items = list(result.opportunities).filter(isRecord);
		for (const o of items) {
			const status = str(o.status).toLowerCase();
			const stage = str(o.pipelineStageId);
			const outcome = confirmed.has(str(o.id)) || status === 'won' || pipeline.sold.has(stage) ? 'sold' : status === 'lost' || status === 'abandoned' || pipeline.lost.has(stage) ? 'lost' : 'open';
			add(tally, leadSource(str(o.source), firstMedium(o)), outcome);
		}
		const last = items[items.length - 1];
		if (items.length < PAGE_SIZE || !last || !Array.isArray(last.sort)) return;
		after = last.sort;
	}
}

async function countContacts(access: Access, window: { start: number; end: number }, tally: Tally): Promise<void> {
	let after: unknown[] | undefined;
	for (let page = 0; page < MAX_PAGES; page++) {
		const result = await request(access, 'POST', '/contacts/search', {
			locationId: access.location_id,
			pageLimit: PAGE_SIZE,
			filters: [{ field: 'dateAdded', operator: 'range', value: { gte: new Date(window.start).toISOString(), lt: new Date(window.end).toISOString() } }],
			sort: [{ field: 'dateAdded', direction: 'asc' }],
			...(after ? { searchAfter: after } : {})
		});
		const items = list(result.contacts).filter(isRecord);
		for (const c of items) {
			const attribution = isRecord(c.attributionSource) ? c.attributionSource : {};
			add(tally, leadSource(str(c.source), str(attribution.medium)), 'open');
		}
		const last = items[items.length - 1];
		if (items.length < PAGE_SIZE || !last || !Array.isArray(last.searchAfter)) return;
		after = last.searchAfter;
	}
}

/** Largest sources first; past MAX_ROWS the smallest fold into one "Other" row. */
function topRows(rows: SourceRow[]): SourceRow[] {
	const sorted = rows.sort((a, b) => b.leads - a.leads || a.name.localeCompare(b.name));
	if (sorted.length <= MAX_ROWS) return sorted;
	const rest = sorted.slice(MAX_ROWS - 1);
	const other = rest.reduce((t, r) => ({ ...t, leads: t.leads + r.leads, sold: t.sold + r.sold, open: t.open + r.open, lost: t.lost + r.lost }), { name: `Other (${rest.length} sources)`, leads: 0, sold: 0, open: 0, lost: 0 });
	return [...sorted.slice(0, MAX_ROWS - 1), other];
}

interface Dealership {
	dealer: string;
	logo: string;
	timezone: string;
}

async function dealership(access: Access): Promise<Dealership> {
	const location = await request(access, 'GET', `/locations/${encodeURIComponent(access.location_id)}`);
	const loc = isRecord(location.location) ? location.location : {};
	return {
		dealer: str(loc.name),
		logo: str(loc.logoUrl) || (isRecord(loc.business) ? str(loc.business.logoUrl) : ''),
		timezone: str(loc.timezone) || 'America/Chicago'
	};
}

export async function buildReport(access: Access, look: DealerLook, month: string | null): Promise<LeadReport> {
	const { dealer, logo, timezone } = await dealership(access);
	const months = recentMonths(timezone);
	const current = monthKey(...localYearMonth(timezone));
	const chosen = month && months.includes(month) ? month : current;
	const window = monthWindow(chosen, timezone);
	const tally: Tally = { rows: new Map(), imported: 0 };
	let pipelineName = '';
	if (look.mode === 'opportunities') {
		const pipeline = await leadPipeline(access, look.pipeline);
		if (pipeline) {
			pipelineName = pipeline.name;
			await countOpportunities(access, pipeline, window, tally);
		}
	} else {
		await countContacts(access, window, tally);
	}
	const all = [...tally.rows.values()];
	const totals = all.reduce((t, r) => ({ ...t, leads: t.leads + r.leads, sold: t.sold + r.sold, open: t.open + r.open, lost: t.lost + r.lost }), { name: 'Total', leads: 0, sold: 0, open: 0, lost: 0 });
	return {
		dealer,
		logo,
		brand: look.brand,
		timezone,
		mode: look.mode,
		flag: look.flag ?? '',
		month: chosen,
		months,
		partial: chosen === current,
		pipeline: pipelineName,
		totals,
		rows: topRows(all),
		imported: tally.imported,
		updated: new Date().toISOString()
	};
}

export interface Buyer {
	name: string;
	source: string;
	leadOn: string;
	soldOn: string;
	rex: RexContact;
	household: boolean;
	help: string[];
}

export interface SoldReport {
	dealer: string;
	logo: string;
	brand: string;
	timezone: string;
	month: string;
	months: string[];
	partial: boolean;
	buyers: Buyer[];
	updated: string;
}

/** The calendar date of an instant in the dealership's zone, YYYY-MM-DD. */
const localDate = (at: string, timezone: string): string => new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(at));

/** Confirmed sales in one month, newest first, with each lead's name, source and arrival date. */
export async function buildSoldReport(access: Access, look: DealerLook, month: string | null): Promise<SoldReport> {
	const { dealer, logo, timezone } = await dealership(access);
	const months = recentMonths(timezone);
	const current = monthKey(...localYearMonth(timezone));
	const sales = confirmedSales(access.location_id);
	const newest = sales.map(sale => sale.soldOn.slice(0, 7)).sort().pop();
	const chosen = month && months.includes(month) ? month : newest && months.includes(newest) ? newest : current;
	const buyers: Buyer[] = [];
	for (const sale of sales.filter(s => s.soldOn.startsWith(chosen)).sort((a, b) => b.soldOn.localeCompare(a.soldOn))) {
		const result = await request(access, 'GET', `/opportunities/${encodeURIComponent(sale.opportunityId)}`);
		const o = isRecord(result.opportunity) ? result.opportunity : {};
		const contact = isRecord(o.contact) ? o.contact : {};
		buyers.push({
			name: str(contact.name) || str(o.name),
			source: leadSource(str(o.source), firstMedium(o)) ?? 'No source',
			leadOn: str(o.createdAt) ? localDate(str(o.createdAt), timezone) : '',
			soldOn: sale.soldOn,
			rex: sale.rex,
			household: sale.household ?? false,
			help: sale.help ?? []
		});
	}
	return { dealer, logo, brand: look.brand, timezone, month: chosen, months, partial: chosen === current, buyers, updated: new Date().toISOString() };
}
