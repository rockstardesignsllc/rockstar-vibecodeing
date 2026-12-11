/**
 * Auto.dev listings as a second opinion on each dealer's inventory count. Auto.dev indexes dealer websites on its own,
 * so once a day the watchdog asks it how many vehicles each dealer lists and compares that with what our crawl or feed
 * holds. A crawl that breaks quietly (a site change, a 403, a feed that stops) shows up as our count falling well below
 * theirs. Internal monitoring only: nothing from Auto.dev reaches the AI agents or shoppers, which keeps it within the
 * free plan's terms (1,000 calls a month; this uses about 160).
 */

const API = 'https://api.auto.dev';
const TIMEOUT_MS = 10_000;

interface ListingResponse {
	data?: { retailListing?: { dealerId?: string } | null } | null;
}

interface ListingsPage {
	total?: number;
}

const get = async <T>(key: string, path: string): Promise<T | null> => {
	const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Auto.dev ${path.split('?')[0]} answered HTTP ${response.status}`);
	return (await response.json()) as T;
};

/**
 * The Auto.dev dealer ids (rooftops) that list these VINs. A dealer that publishes more than one rooftop (McCloskey's
 * two sites) returns each id its sampled VINs belong to. VINs Auto.dev has never seen are skipped.
 */
export async function dealerIdsForVins(key: string, vins: readonly string[]): Promise<string[]> {
	const ids = new Set<string>();
	for (const vin of vins) {
		const listing = await get<ListingResponse>(key, `/listings/${encodeURIComponent(vin)}`);
		const id = listing?.data?.retailListing?.dealerId;
		if (id) ids.add(id);
	}
	return [...ids];
}

/**
 * How many vehicles Auto.dev currently lists for these dealer ids, with its default filters (a price, a vehicle page
 * and photos). Its unfiltered counts carry old syndicated copies of sold cars (Wildcat: 3,054 against 437 on the site).
 */
export async function listingCount(key: string, dealerIds: readonly string[]): Promise<number> {
	const query = new URLSearchParams({ dealerId: dealerIds.join(','), includes: 'total', limit: '1' });
	const page = await get<ListingsPage>(key, `/listings?${query}`);
	if (typeof page?.total !== 'number') throw new Error('Auto.dev gave no total for the dealer listing count');
	return page.total;
}
