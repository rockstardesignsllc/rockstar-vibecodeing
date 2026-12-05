/**
 * Reads one dealer's whole inventory from its own website. Pages are fetched one at a time with a plain bot name,
 * so a nightly run is a handful of requests per dealer.
 */
import { dealerCarSearchIds, readDealerCarSearch, readDealerInspire, readOverfuel, type PageRead } from './parse';
import type { BodyType, CrawlResult, InventoryDealer, Vehicle } from './types';

const USER_AGENT = 'Mozilla/5.0 (compatible; RockstarAI-InventoryBot/1.0; +https://rockstarinfo.com)';
const FETCH_TIMEOUT_MS = 30_000;
/** A runaway page count (a site change) stops here instead of using up the request budget. */
const MAX_PAGES = 30;
const DCS_PAGE_SIZE = 100;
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
const CRAWL_HEADERS: Record<string, string> = { 'user-agent': USER_AGENT, accept: '*/*' };

export async function fetchPage(url: string): Promise<string> {
	let lastError = '';
	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			const response = await fetch(url, {
				headers: CRAWL_HEADERS,
				redirect: 'follow',
				signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
			});
			if (response.ok) return await response.text();
			lastError = `HTTP ${response.status} from ${url}`;
			if (response.status === 403 || response.status === 404) break;
		} catch (error) {
			lastError = `${error instanceof Error ? error.message : String(error)} (${url})`;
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
async function allPages(first: string, pageUrl: (page: number) => string, read: (html: string) => PageRead): Promise<CrawlResult> {
	const one = read(await fetchPage(first));
	const pages = Math.min(MAX_PAGES, one.pages);
	const byId = new Map(one.vehicles.map(v => [v.id, v]));
	for (let page = 2; page <= pages; page++) for (const v of read(await fetchPage(pageUrl(page))).vehicles) if (!byId.has(v.id)) byId.set(v.id, v);
	return { vehicles: [...byId.values()], site_total: one.total, pages };
}

async function crawlDealerCarSearch(dealer: InventoryDealer): Promise<CrawlResult> {
	const read = (html: string) => readDealerCarSearch(html, dealer.origin);
	const result = await allPages(withQuery(dealer, { clearall: 1, pagesize: DCS_PAGE_SIZE }), page => withQuery(dealer, { pagesize: DCS_PAGE_SIZE, page }), read);
	const listingId = (v: Vehicle): string => v.url.match(/\/vdp\/(\d+)\//)?.[1] ?? '';
	const bodyById = new Map<string, BodyType>();
	for (const [filter, body] of DCS_BODY_FILTERS) {
		const first = dealerCarSearchIds(await fetchPage(withQuery(dealer, { clearall: 1, typelist: filter, pagesize: DCS_PAGE_SIZE })));
		const ids = [...first.ids];
		for (let page = 2; page <= Math.min(MAX_PAGES, first.pages); page++) {
			ids.push(...dealerCarSearchIds(await fetchPage(withQuery(dealer, { clearall: 1, typelist: filter, pagesize: DCS_PAGE_SIZE, page }))).ids);
		}
		for (const id of ids) if (!bodyById.has(id)) bodyById.set(id, body);
	}
	for (const v of result.vehicles) v.body = bodyById.get(listingId(v)) ?? '';
	return { ...result, pages: result.pages + DCS_BODY_FILTERS.length };
}

async function crawlDealerInspire(dealer: InventoryDealer): Promise<CrawlResult> {
	const read = (html: string) => readDealerInspire(html, dealer.origin);
	return allPages(withQuery(dealer, { limit: 100, page: 1 }), page => withQuery(dealer, { limit: 100, page }), read);
}

async function crawlOverfuel(dealer: InventoryDealer): Promise<CrawlResult> {
	const read = (html: string) => readOverfuel(html, dealer.origin);
	const base = new URL(dealer.list_path, dealer.origin).toString().replace(/\/$/, '');
	return allPages(base, page => `${base}/page/${page}`, read);
}

/** Every vehicle on the dealer's site right now, plus the total the site itself reports. */
export async function crawlDealer(dealer: InventoryDealer): Promise<CrawlResult> {
	switch (dealer.platform) {
		case 'dealercarsearch':
			return crawlDealerCarSearch(dealer);
		case 'dealerinspire':
			return crawlDealerInspire(dealer);
		case 'overfuel':
			return crawlOverfuel(dealer);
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

/** Reads one page with the dealer's own reader and counts its vehicles. */
function vehiclesOnPage(dealer: InventoryDealer, html: string): number {
	switch (dealer.platform) {
		case 'dealercarsearch':
			return readDealerCarSearch(html, dealer.origin).vehicles.length;
		case 'dealerinspire':
			return readDealerInspire(html, dealer.origin).vehicles.length;
		case 'overfuel':
			return readOverfuel(html, dealer.origin).vehicles.length;
	}
}

/** The data center and country this code's outbound requests leave from. */
async function egressLocation(): Promise<string> {
	try {
		const trace = await (await fetch('https://www.cloudflare.com/cdn-cgi/trace', { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })).text();
		const field = (name: string): string => trace.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1]?.trim() ?? '?';
		return `${field('colo')} ${field('loc')}`;
	} catch (error) {
		return `unknown (${error instanceof Error ? error.message : String(error)})`;
	}
}

/** Fetches a few of the dealer's own pages with each honest client name and reports what the site answered, and from where. */
export async function probeDealer(dealer: InventoryDealer): Promise<ProbeReport> {
	const listUrl = new URL(dealer.list_path, dealer.origin).toString();
	const urls = [listUrl, new URL('/inventory.md', dealer.origin).toString()];
	const rows: ProbeRow[] = [];
	for (const url of urls) {
		for (const [agent, headers] of PROBE_VARIANTS) {
			try {
				const response = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
				const body = await response.text();
				let vehicles: number | null = null;
				let readError = '';
				if (response.ok && url === listUrl) {
					try {
						vehicles = vehiclesOnPage(dealer, body);
					} catch (error) {
						readError = error instanceof Error ? error.message : String(error);
					}
				}
				rows.push({
					url,
					agent,
					status: response.status,
					server: response.headers.get('server') ?? '',
					cf_ray: response.headers.has('cf-ray'),
					bytes: body.length,
					vehicles,
					note: response.ok ? readError : body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
				});
			} catch (error) {
				rows.push({ url, agent, status: 0, server: '', cf_ray: false, bytes: 0, vehicles: null, note: error instanceof Error ? error.message : String(error) });
			}
		}
	}
	return { where: await egressLocation(), rows };
}
