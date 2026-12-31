/**
 * Runs crawl jobs in short ticks on the Worker itself. Page requests leave from this isolate, the same place the
 * browser-started crawl succeeded. Progress is saved after every batch so the next cron or alarm resumes.
 */
import {
	crawlDealer,
	crawlDealerInspireBatch,
	directGet,
	finishDealerInspire,
	loadDealerInspireUrls,
	type FetchLog,
	type InspireProgress,
	type PageGet
} from './crawl';
import { inventoryDealer } from './dealers';
import { inventoryDesk } from './store';
import type { CrawlOutcome, Env, Vehicle } from './types';

const TICK_BUDGET_MS = 45_000;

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
	const failed = log.filter(row => !row.ok);
	console.log(
		JSON.stringify({
			event: 'inventory_crawl_batch',
			slug,
			pages_done: pagesDone,
			pages_total: pagesTotal,
			requests: log.length,
			failed: failed.length,
			statuses: log.map(row => ({ url: row.url, status: row.status, attempt: row.attempt, ok: row.ok }))
		})
	);
};

async function runOneTick(env: Env, get: PageGet): Promise<boolean> {
	const desk = inventoryDesk(env);
	const claimed = await desk.claimTick();
	if (!claimed) return false;
	const dealer = inventoryDealer(claimed.slug);
	if (!dealer) {
		return true;
	}
	const log: FetchLog[] = [];
	try {
		if (dealer.platform === 'dealerinspire') {
			let state = parseState(claimed.state);
			if (!state?.inspire) {
				const urls = await loadDealerInspireUrls(dealer, get, log);
				state = { kind: 'inspire', inspire: { urls, cursor: 0, vehicles: [], unreadable: [], unread_ids: [] } };
				await desk.saveProgress(dealer.slug, 1, urls.length + 1, 0, `listed ${urls.length} vehicle pages`, JSON.stringify(state));
				logBatch(dealer.slug, 1, urls.length + 1, log);
				return true;
			}
			const next = await crawlDealerInspireBatch(get, state.inspire, undefined, log);
			const pagesDone = next.cursor + 1;
			const pagesTotal = next.urls.length + 1;
			logBatch(dealer.slug, pagesDone, pagesTotal, log);
			if (next.cursor < next.urls.length) {
				await desk.saveProgress(
					dealer.slug,
					pagesDone,
					pagesTotal,
					next.vehicles.length,
					`read ${next.cursor} of ${next.urls.length} vehicle pages`,
					JSON.stringify({ kind: 'inspire', inspire: next } satisfies JobState)
				);
				return true;
			}
			let outcome: CrawlOutcome;
			try {
				outcome = { ok: true, result: finishDealerInspire(next) };
			} catch (error) {
				outcome = { ok: false, error: error instanceof Error ? error.message : String(error) };
			}
			await desk.finishJob(dealer, outcome, claimed.alert_now);
			return true;
		}

		await desk.saveProgress(dealer.slug, 0, 1, 0, 'reading dealer pages', JSON.stringify({ kind: 'full' } satisfies JobState));
		const result = await crawlDealer(dealer, get, log);
		logBatch(dealer.slug, result.pages, result.pages, log);
		await desk.finishJob(dealer, { ok: true, result }, claimed.alert_now);
		return true;
	} catch (error) {
		logBatch(dealer.slug, 0, 0, log);
		await desk.failJob(dealer, error instanceof Error ? error.message : String(error), claimed.alert_now);
		return true;
	}
}

/**
 * Runs ticks until the budget is used or no job is waiting. Called by cron, by Crawl now (via waitUntil), and by the
 * every-minute resume.
 */
export async function runCrawlTicks(env: Env, budgetMs = TICK_BUDGET_MS, get: PageGet = directGet): Promise<number> {
	const started = Date.now();
	let ticks = 0;
	while (Date.now() - started < budgetMs) {
		const worked = await runOneTick(env, get);
		if (!worked) break;
		ticks++;
	}
	return ticks;
}
