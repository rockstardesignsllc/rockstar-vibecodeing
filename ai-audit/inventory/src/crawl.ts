/**
 * Reads one dealer's whole inventory from its own website. Pages are fetched one at a time with a plain bot name:
 * a handful of list pages for most platforms, one page per vehicle for DealerInspire.
 *
 * Long DealerInspire crawls are split into batches so a cron or alarm invocation can stop, save progress, and resume.
 */
import { readFeed } from './feed';
import { dealerCarSearchIds, dealerInspireVehicleUrls, readDealerCarSearch, readDealerInspireVehicle, readOverfuel, type PageRead } from './parse';
import type { BodyType, CrawlResult, InventoryDealer, Vehicle } from './types';

const USER_AGENT = 'Mozilla/5.0 (compatible; RockstarAI-InventoryBot/1.0; +https://rockstarinfo.com)';
const FETCH_TIMEOUT_MS = 30_000;
/** A runaway page count (a site change) stops here instead of using up the request budget. */
const MAX_PAGES = 30;
const DCS_PAGE_SIZE = 100;
/** DealerInspire sites ask crawlers for one request a second (robots.txt Crawl-delay: 1). */
export const DEALERINSPIRE_DELAY_MS = 1_000;
/** A DealerInspire run fails, keeping yesterday's list, when more than this share of vehicle pages can't be read. */
export const DEALERINSPIRE_MAX_UNREADABLE = 0.2;
/** A runaway sitemap (a site change) stops here instead of using up the request budget. */
const DEALERINSPIRE_MAX_VEHICLES = 900;
/** How many vehicle pages one tick reads before saving progress. About 40 seconds at one page a second. */
export const DEALERINSPIRE_BATCH = 40;
const MAX_ATTEMPTS = 4;
/** DealerCarSearch body filters and the body type each one means. Its "Wagon" holds the SUVs (Equinox, Durango, XT5). */
const DCS_BODY_FILTERS: readonly [string, BodyType][] = [
	['Sedan', 'Sedan'],
	['Coupe', 'Coupe'],
	['Convertible', 'Convertible'],
	['Hatchback', 'Hatchback'],
	['Wagon', 'SUV'],
	['SUV', 'SUV'],
	['Truck', 'Truck'],
	['Van', 'Van'],
	['Minivan', 'Van']
];

/** The headers every crawl request sends. */
export const CRAWL_HEADERS: Record<string, string> = { 'user-agent': USER_AGENT, accept: '*/*' };

/** What a site answered one request: status, the server and Cloudflare ray headers, and the body text. */
export interface FetchedPage {
	status: number;
	server: string;
	cf_ray: boolean;
	body: string;
	retry_after_ms: number | null;
}

/** Fetches one URL with the given headers. */
export type PageGet = (url: string, headers: Record<string, string>) => Promise<FetchedPage>;

const retryAfterMs = (header: string | null): number | null => {
	if (!header) return null;
	const seconds = Number(header);
	if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, 60_000);
	const when = Date.parse(header);
	if (Number.isNaN(when)) return null;
	return Math.min(Math.max(when - Date.now(), 0), 60_000);
};

/** True when the status is worth waiting and trying again. */
export const isRetryableStatus = (status: number): boolean => status === 429 || status >= 500;

/** How long to wait before the next attempt. */
export const backoffMs = (attempt: number, retryAfter: number | null): number => retryAfter ?? Math.min(1000 * 2 ** attempt, 16_000);

/** Fetches a URL from wherever this code runs. */
export const directGet: PageGet = async (url, headers) => {
	const response = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
	return {
		status: response.status,
		server: response.headers.get('server') ?? '',
		cf_ray: response.headers.has('cf-ray'),
		body: await response.text(),
		retry_after_ms: retryAfterMs(response.headers.get('retry-after'))
	};
};

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

export interface FetchLog {
	url: string;
	status: number;
	attempt: number;
	ok: boolean;
	note: string;
}

async function fetchPage(get: PageGet, url: string, log?: FetchLog[]): Promise<string> {
	let lastError = '';
	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		try {
			const page = await get(url, CRAWL_HEADERS);
			if (page.status >= 200 && page.status < 300) {
				log?.push({ url, status: page.status, attempt: attempt + 1, ok: true, note: '' });
				return page.body;
			}
			lastError = `HTTP ${page.status} from ${url}`;
			log?.push({ url, status: page.status, attempt: attempt + 1, ok: false, note: lastError });
			if (page.status === 403 || page.status === 404) break;
			if (!isRetryableStatus(page.status) || attempt === MAX_ATTEMPTS - 1) break;
			await sleep(backoffMs(attempt, page.retry_after_ms));
		} catch (error) {
			lastError = `${error instanceof Error ? error.message : String(error)} (${url})`;
			log?.push({ url, status: 0, attempt: attempt + 1, ok: false, note: lastError });
			if (attempt === MAX_ATTEMPTS - 1) break;
			await sleep(backoffMs(attempt, null));
		}
	}
	throw new Error(lastError);
}

const withQuery = (dealer: InventoryDealer, query: Record<string, string | number>): string => {
	const url = new URL(dealer.list_path, dealer.origin);
	for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
	return url.toString();
};

/** Reads page 1, then every further page `pageUrl` names, and joins the vehicles without duplicates. */
async function allPages(get: PageGet, first: string, pageUrl: (page: number) => string, read: (html: string) => PageRead, log?: FetchLog[]): Promise<CrawlResult> {
	const one = read(await fetchPage(get, first, log));
	const pages = Math.min(MAX_PAGES, one.pages);
	const byId = new Map(one.vehicles.map(v => [v.id, v]));
	for (let page = 2; page <= pages; page++) for (const v of read(await fetchPage(get, pageUrl(page), log)).vehicles) if (!byId.has(v.id)) byId.set(v.id, v);
	return { vehicles: [...byId.values()], site_total: one.total, pages };
}

async function crawlDealerCarSearch(dealer: InventoryDealer, get: PageGet, log?: FetchLog[]): Promise<CrawlResult> {
	const read = (html: string) => readDealerCarSearch(html, dealer.origin);
	const result = await allPages(get, withQuery(dealer, { clearall: 1, pagesize: DCS_PAGE_SIZE }), page => withQuery(dealer, { pagesize: DCS_PAGE_SIZE, page }), read, log);
	const listingId = (v: Vehicle): string => v.url.match(/\/vdp\/(\d+)\//)?.[1] ?? '';
	const bodyById = new Map<string, BodyType>();
	for (const [filter, body] of DCS_BODY_FILTERS) {
		const first = dealerCarSearchIds(await fetchPage(get, withQuery(dealer, { clearall: 1, typelist: filter, pagesize: DCS_PAGE_SIZE }), log));
		const ids = [...first.ids];
		for (let page = 2; page <= Math.min(MAX_PAGES, first.pages); page++) {
			ids.push(...dealerCarSearchIds(await fetchPage(get, withQuery(dealer, { clearall: 1, typelist: filter, pagesize: DCS_PAGE_SIZE, page }), log)).ids);
		}
		for (const id of ids) if (!bodyById.has(id)) bodyById.set(id, body);
	}
	for (const v of result.vehicles) v.body = bodyById.get(listingId(v)) ?? '';
	return { ...result, pages: result.pages + DCS_BODY_FILTERS.length };
}

export interface InspireProgress {
	urls: string[];
	cursor: number;
	vehicles: Vehicle[];
	unreadable: string[];
	unread_ids: string[];
}

/** Loads the DealerInspire sitemap and returns the vehicle page URLs to walk. */
export async function loadDealerInspireUrls(dealer: InventoryDealer, get: PageGet, log?: FetchLog[]): Promise<string[]> {
	const urls = dealerInspireVehicleUrls(await fetchPage(get, new URL(dealer.list_path, dealer.origin).toString(), log)).slice(0, DEALERINSPIRE_MAX_VEHICLES);
	if (!urls.length) throw new Error('the inventory sitemap lists no vehicle pages (the site may have changed)');
	return urls;
}

/**
 * Reads the next batch of DealerInspire vehicle pages, one a second. Returns the updated progress. The caller saves it
 * so a later tick can resume at `cursor`.
 */
export async function crawlDealerInspireBatch(get: PageGet, progress: InspireProgress, batch = DEALERINSPIRE_BATCH, log?: FetchLog[]): Promise<InspireProgress> {
	const byId = new Map(progress.vehicles.map(v => [v.id, v]));
	const unreadable = [...progress.unreadable];
	const unreadIds = [...progress.unread_ids];
	const end = Math.min(progress.urls.length, progress.cursor + batch);
	for (let i = progress.cursor; i < end; i++) {
		const url = progress.urls[i] ?? '';
		if (i > 0) await sleep(DEALERINSPIRE_DELAY_MS);
		try {
			const vehicle = readDealerInspireVehicle(await fetchPage(get, url, log), url);
			if (vehicle) {
				byId.set(vehicle.id, vehicle);
			} else {
				unreadable.push(url);
				const vin = url.match(/-([a-hj-npr-z0-9]{17})\/?$/i)?.[1];
				if (vin) unreadIds.push(vin.toUpperCase());
			}
		} catch (error) {
			unreadable.push(`${url} (${error instanceof Error ? error.message : String(error)})`);
			const vin = url.match(/-([a-hj-npr-z0-9]{17})\/?$/i)?.[1];
			if (vin) unreadIds.push(vin.toUpperCase());
		}
	}
	return { urls: progress.urls, cursor: end, vehicles: [...byId.values()], unreadable, unread_ids: unreadIds };
}

/** Turns a finished DealerInspire walk into a crawl result, or throws when too many pages were unreadable. */
export function finishDealerInspire(progress: InspireProgress): CrawlResult {
	if (progress.unreadable.length > progress.urls.length * DEALERINSPIRE_MAX_UNREADABLE) {
		throw new Error(`${progress.unreadable.length} of ${progress.urls.length} vehicle pages could not be read, first: ${progress.unreadable[0]}`);
	}
	return { vehicles: progress.vehicles, site_total: progress.urls.length, pages: progress.urls.length + 1, unread_ids: progress.unread_ids };
}

/**
 * DealerInspire: the inventory sitemap lists every vehicle page, and each page carries that vehicle's record. Pages are
 * read one a second, as the site's robots.txt asks, so a dealer with 370 vehicles takes about seven minutes.
 */
async function crawlDealerInspire(dealer: InventoryDealer, get: PageGet, log?: FetchLog[]): Promise<CrawlResult> {
	const urls = await loadDealerInspireUrls(dealer, get, log);
	let progress: InspireProgress = { urls, cursor: 0, vehicles: [], unreadable: [], unread_ids: [] };
	while (progress.cursor < urls.length) progress = await crawlDealerInspireBatch(get, progress, DEALERINSPIRE_BATCH, log);
	return finishDealerInspire(progress);
}

async function crawlOverfuel(dealer: InventoryDealer, get: PageGet, log?: FetchLog[]): Promise<CrawlResult> {
	const read = (html: string) => readOverfuel(html, dealer.origin);
	const base = new URL(dealer.list_path, dealer.origin).toString().replace(/\/$/, '');
	return allPages(get, base, page => `${base}/page/${page}`, read, log);
}

/** Reads every CSV link the dealer's vendor publishes and joins them; a vehicle listed twice is kept once. */
async function crawlCsv(dealer: InventoryDealer, get: PageGet, log?: FetchLog[]): Promise<CrawlResult> {
	const urls = dealer.csv_urls ?? [];
	if (!urls.length) throw new Error(`${dealer.slug} has platform "csv" but no csv_urls`);
	const byId = new Map<string, Vehicle>();
	for (const url of urls) for (const v of readFeed(await fetchPage(get, url, log), dealer).vehicles) if (!byId.has(v.id)) byId.set(v.id, v);
	return { vehicles: [...byId.values()], site_total: null, pages: urls.length };
}

/** Every vehicle on the dealer's site right now, plus the total the site itself reports. */
export async function crawlDealer(dealer: InventoryDealer, get: PageGet, log?: FetchLog[]): Promise<CrawlResult> {
	switch (dealer.platform) {
		case 'dealercarsearch':
			return crawlDealerCarSearch(dealer, get, log);
		case 'dealerinspire':
			return crawlDealerInspire(dealer, get, log);
		case 'overfuel':
			return crawlOverfuel(dealer, get, log);
		case 'csv':
			return crawlCsv(dealer, get, log);
	}
}

/** Honest request variants tried by the admin probe, to see what a site refuses: the bot name, or the old browser-style Accept headers. */
const PROBE_VARIANTS: readonly [string, Record<string, string>][] = [
	['bot', CRAWL_HEADERS],
	['plain', { 'user-agent': 'RockstarAI-Inventory/1.0 (+https://rockstarinfo.com)', accept: '*/*' }],
	['bot+html-accept', { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en-US,en;q=0.9' }]
];

export interface ProbeRow {
	url: string;
	agent: string;
	status: number;
	server: string;
	cf_ray: boolean;
	bytes: number;
	/** Vehicles the dealer's reader finds on the page, for a list page that loaded. */
	vehicles: number | null;
	note: string;
}

export interface ProbeReport {
	/** Where the requests left Cloudflare from: data center code and country, as Cloudflare's trace page reports them. */
	where: string;
	rows: ProbeRow[];
}

/** Reads one page with the dealer's own reader and counts its vehicles (for DealerInspire, the vehicle pages its sitemap lists). */
function vehiclesOnPage(dealer: InventoryDealer, html: string): number {
	switch (dealer.platform) {
		case 'dealercarsearch':
			return readDealerCarSearch(html, dealer.origin).vehicles.length;
		case 'dealerinspire':
			return dealerInspireVehicleUrls(html).length;
		case 'overfuel':
			return readOverfuel(html, dealer.origin).vehicles.length;
		case 'csv':
			return readFeed(html, dealer).vehicles.length;
	}
}

/** The data center and country this code's outbound requests leave from. */
async function egressLocation(get: PageGet): Promise<string> {
	try {
		const trace = (await get('https://www.cloudflare.com/cdn-cgi/trace', {})).body;
		const field = (name: string): string => trace.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1]?.trim() ?? '?';
		return `${field('colo')} ${field('loc')}`;
	} catch (error) {
		return `unknown (${error instanceof Error ? error.message : String(error)})`;
	}
}

/** Fetches a few of the dealer's own pages with each honest client name and reports what the site answered, and from where. */
export async function probeDealer(dealer: InventoryDealer, get: PageGet): Promise<ProbeReport> {
	const listUrl = dealer.csv_urls?.[0] ?? new URL(dealer.list_path, dealer.origin).toString();
	const urls = [listUrl, new URL('/inventory.md', dealer.origin).toString()];
	const rows: ProbeRow[] = [];
	for (const url of urls) {
		for (const [agent, headers] of PROBE_VARIANTS) {
			try {
				const page = await get(url, headers);
				const ok = page.status >= 200 && page.status < 300;
				let vehicles: number | null = null;
				let readError = '';
				if (ok && url === listUrl) {
					try {
						vehicles = vehiclesOnPage(dealer, page.body);
					} catch (error) {
						readError = error instanceof Error ? error.message : String(error);
					}
				}
				rows.push({
					url,
					agent,
					status: page.status,
					server: page.server,
					cf_ray: page.cf_ray,
					bytes: page.body.length,
					vehicles,
					note: ok ? readError : page.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
				});
			} catch (error) {
				rows.push({ url, agent, status: 0, server: '', cf_ray: false, bytes: 0, vehicles: null, note: error instanceof Error ? error.message : String(error) });
			}
		}
	}
	return { where: await egressLocation(get), rows };
}
