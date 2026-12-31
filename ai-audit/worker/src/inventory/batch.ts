/**
 * One short crawl batch, run while the Worker is answering an HTTP request from the setup page. Jay Hodge Ford and the
 * other browser-trigger dealers accept that path and refuse the cron/alarm crawler, even through InventoryFetcher.
 * Progress is saved in InventoryDesk after every batch so a dropped tab resumes from the cursor.
 */
import {
	crawlDealer,
	crawlDealerInspireBatch,
	finishDealerInspire,
	loadDealerInspireUrls,
	type FetchLog,
	type InspireProgress,
	type PageGet
} from './crawl';
import { inventoryDealer } from './dealers';
import { inventoryDesk } from './store';
import type { Env } from '../types';
import type { CrawlJob, CrawlOutcome, CrawlSummary, Vehicle } from './types';

interface JobState {
	kind: 'inspire' | 'full';
	inspire?: InspireProgress;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const isVehicle = (value: unknown): value is Vehicle =>
	isRecord(value) && typeof value.id === 'string' && typeof value.vin === 'string' && typeof value.url === 'string';

const parseInspire = (value: unknown): InspireProgress | null => {
	if (!isRecord(value) || !Array.isArray(value.urls) || typeof value.cursor !== 'number' || !Array.isArray(value.vehicles) || !Array.isArray(value.unreadable) || !Array.isArray(value.unread_ids)) {
		return null;
	}
	return {
		urls: value.urls.filter((url): url is string => typeof url === 'string'),
		cursor: value.cursor,
		vehicles: value.vehicles.filter(isVehicle),
		unreadable: value.unreadable.filter((row): row is string => typeof row === 'string'),
		unread_ids: value.unread_ids.filter((id): id is string => typeof id === 'string')
	};
};

const parseState = (raw: string): JobState | null => {
	if (!raw) return null;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!isRecord(parsed)) return null;
		if (parsed.kind === 'full') return { kind: 'full' };
		if (parsed.kind !== 'inspire') return null;
		const inspire = parseInspire(parsed.inspire);
		return inspire ? { kind: 'inspire', inspire } : { kind: 'inspire' };
	} catch {
		return null;
	}
};

const logBatch = (slug: string, pagesDone: number, pagesTotal: number, log: FetchLog[]): void => {
	console.log(
		JSON.stringify({
			event: 'inventory_crawl_batch',
			slug,
			pages_done: pagesDone,
			pages_total: pagesTotal,
			requests: log.length,
			failed: log.filter(row => !row.ok).length,
			statuses: log.map(row => ({ url: row.url, status: row.status, attempt: row.attempt, ok: row.ok }))
		})
	);
};

/** Page requests made through InventoryFetcher, the same Worker path the browser-started crawl already used. */
export const fetcherGet = (env: Env): PageGet => (url, headers) => env.INVENTORY_FETCHER.get(url, headers);

/**
 * Reads the next batch for one dealer and saves progress. Returns the job after this batch, plus the crawl summary
 * when the run finished.
 */
export async function runNextBatch(env: Env, slug: string, get: PageGet = fetcherGet(env)): Promise<{ job: CrawlJob | null; summary?: CrawlSummary; busy?: boolean }> {
	const desk = inventoryDesk(env);
	const dealer = inventoryDealer(slug);
	if (!dealer) throw new Error(`unknown dealer ${slug}`);
	const claimed = await desk.claimBatch(slug);
	if (!claimed) throw new Error(`no crawl is running for ${slug}; start one first`);
	if (claimed.busy) return { job: await desk.job(slug), busy: true };

	const log: FetchLog[] = [];
	try {
		if (dealer.platform === 'dealerinspire') {
			let state = parseState(claimed.state);
			if (!state?.inspire) {
				const urls = await loadDealerInspireUrls(dealer, get, log);
				state = { kind: 'inspire', inspire: { urls, cursor: 0, vehicles: [], unreadable: [], unread_ids: [] } };
				const job = await desk.saveProgress(dealer.slug, 1, urls.length + 1, 0, `listed ${urls.length} vehicle pages`, JSON.stringify(state));
				logBatch(dealer.slug, 1, urls.length + 1, log);
				return { job };
			}
			const next = await crawlDealerInspireBatch(get, state.inspire, undefined, log);
			const pagesDone = next.cursor + 1;
			const pagesTotal = next.urls.length + 1;
			logBatch(dealer.slug, pagesDone, pagesTotal, log);
			if (next.cursor < next.urls.length) {
				const job = await desk.saveProgress(
					dealer.slug,
					pagesDone,
					pagesTotal,
					next.vehicles.length,
					`read ${next.cursor} of ${next.urls.length} vehicle pages`,
					JSON.stringify({ kind: 'inspire', inspire: next } satisfies JobState)
				);
				return { job };
			}
			let outcome: CrawlOutcome;
			try {
				outcome = { ok: true, result: finishDealerInspire(next) };
			} catch (error) {
				outcome = { ok: false, error: error instanceof Error ? error.message : String(error) };
			}
			const finished = await desk.finishJob(dealer, outcome, claimed.alert_now);
			return finished;
		}

		await desk.saveProgress(dealer.slug, 0, 1, 0, 'reading dealer pages', JSON.stringify({ kind: 'full' } satisfies JobState));
		const result = await crawlDealer(dealer, get, log);
		logBatch(dealer.slug, result.pages, result.pages, log);
		return desk.finishJob(dealer, { ok: true, result }, claimed.alert_now);
	} catch (error) {
		logBatch(dealer.slug, 0, 0, log);
		return desk.finishJob(dealer, { ok: false, error: error instanceof Error ? error.message : String(error) }, claimed.alert_now);
	}
}
