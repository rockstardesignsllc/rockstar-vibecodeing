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

export async function fetchPage(url: string): Promise<string> {
	let lastError = '';
	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			const response = await fetch(url, {
				headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en-US,en;q=0.9' },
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
