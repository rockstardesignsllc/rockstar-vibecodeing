/**
 * InventoryDesk: one Durable Object that holds every dealer's current inventory and runs the crawls.
 *
 * The nightly run (1 AM Central) queues every dealer and the alarm crawls them one at a time, so each dealer gets its
 * own request budget. A crawl replaces the dealer's list: sold units drop off and new arrivals are added. When a crawl
 * fails, finds nothing, or finds less than half of what was there the night before, the old list is kept, so a website
 * outage never empties a dealer's inventory. Mat gets one email per run listing the dealers whose crawls just started
 * failing; a dealer that keeps failing is not emailed about again until a crawl has worked. The 10 minute cron also queues any dealer that has
 * never been crawled, or whose last good crawl is more than a day and a half old.
 */
import { DurableObject } from 'cloudflare:workers';
import { notifyMat } from '../coachdemo';
import type { Env } from '../types';
import { dealerIdsForVins, listingCount } from './autodev';
import { crawlDealer, directGet, probeDealer, type PageGet, type ProbeReport } from './crawl';
import { FEED_DEALERS, INVENTORY_DEALERS, inventoryDealer } from './dealers';

/** Dealers the Worker's own schedule crawls; the rest are crawled by the admin's nightly browser run. */
const SCHEDULED_DEALERS = INVENTORY_DEALERS.filter(d => d.crawl_trigger === 'schedule');
import type { CrawlJob, CrawlJobStatus, CrawlOutcome, CrawlStatus, CrawlSummary, InventoryDealer, StoredVehicle, Vehicle } from './types';

const HOUR_MS = 60 * 60 * 1000;
/** A dealer whose last good crawl is older than this is crawled again by the 10 minute cron. */
const STALE_MS = 36 * HOUR_MS;
/** ...but not more often than this while its crawls keep failing. */
const RETRY_GAP_MS = 6 * HOUR_MS;
/** A crawl that finds fewer than this share of the previous count is treated as a broken read, not a sell-off. */
const MIN_SHARE_OF_PREVIOUS = 0.5;
const MIN_COUNT_FOR_SHARE_CHECK = 10;
const KEEP_CRAWLS = 60;
const NEXT_DEALER_DELAY_MS = 5_000;
/** A batch that dies without unlocking is treated as abandoned after this long, and the next HTTP batch resumes it. */
const BATCH_LOCK_MS = 90_000;

/** The Auto.dev count check runs once a day per dealer, from this hour Central, after the night's crawls and feeds. */
const WATCH_FROM_HOUR = 6;
const WATCH_GAP_MS = 20 * HOUR_MS;
/** Dealer ids are looked up again this often, in case a dealer's site moves or Auto.dev re-ids it. */
const WATCH_REDISCOVER_MS = 30 * 24 * HOUR_MS;
const WATCH_SAMPLE_VINS = 6;
const WATCH_HISTORY_MS = 14 * 24 * HOUR_MS;
const WATCH_MIN_HISTORY = 3;
/**
 * Today's ours/theirs ratio below this share of the dealer's usual (median) ratio is a problem. Auto.dev's count for a
 * dealer can run well above or below the site's own, so no alert goes out until WATCH_MIN_HISTORY days set the usual.
 */
const WATCH_SHARE_OF_USUAL = 0.7;
const WATCH_MIN_THEIRS = 10;
/** Names how listingCount counts. Changing it clears the check history, since old and new counts don't compare. */
const WATCH_COUNT_MODE = 'default-filters';

const centralHour = (time: number): number =>
	Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date(time)));

const median = (values: number[]): number => {
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
};

type WatchRow = { slug: string; dealer_ids: string; found_at: number; alerting: number };
type WatchCheck = { at: number; ours: number; theirs: number | null; note: string };

/** The latest Auto.dev comparison for a dealer, for the status page. */
export interface WatchStatus {
	at: string;
	ours: number;
	theirs: number | null;
	alerting: boolean;
	note: string;
}

type CrawlRow = { slug: string; at: number; status: CrawlStatus; count: number; added: number; removed: number; site_total: number | null; note: string };

export interface DealerStatus {
	slug: string;
	name: string;
	location_id: string;
	platform: string;
	crawl_trigger: InventoryDealer['crawl_trigger'];
	inventory_url: string;
	vehicles: number;
	no_price: number;
	last_crawl: CrawlSummary | null;
	last_good_crawl: string | null;
	recent: CrawlSummary[];
	autodev: WatchStatus | null;
	crawl_job: CrawlJob | null;
}

type JobRow = {
	slug: string;
	status: CrawlJobStatus;
	trigger: string;
	started_at: number;
	updated_at: number;
	pages_done: number;
	pages_total: number;
	vehicles_found: number;
	note: string;
	alert_now: number;
	lock_until: number;
	state: string;
};

export interface ClaimedBatch {
	slug: string;
	alert_now: boolean;
	state: string;
	busy: boolean;
}

const toSummary = (row: CrawlRow): CrawlSummary => ({ ...row, at: new Date(row.at).toISOString() });

const toJob = (row: JobRow): CrawlJob => ({
	slug: row.slug,
	status: row.status,
	trigger: row.trigger,
	started_at: new Date(row.started_at).toISOString(),
	updated_at: new Date(row.updated_at).toISOString(),
	pages_done: row.pages_done,
	pages_total: row.pages_total,
	vehicles_found: row.vehicles_found,
	note: row.note
});

const escape = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The one InventoryDesk, pinned to eastern North America. The dealers' sites refuse requests from outside the US.
 */
export const inventoryDesk = (env: Env): DurableObjectStub<InventoryDesk> =>
	env.INVENTORY_DESK.get(env.INVENTORY_DESK.idFromName('us'), { locationHint: 'enam' });

export class InventoryDesk extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.blockConcurrencyWhile(async () => {
			ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS vehicles (slug TEXT NOT NULL, id TEXT NOT NULL, first_seen INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (slug, id))`);
			ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS crawls (
				slug TEXT NOT NULL,
				at INTEGER NOT NULL,
				status TEXT NOT NULL,
				count INTEGER NOT NULL,
				added INTEGER NOT NULL,
				removed INTEGER NOT NULL,
				site_total INTEGER,
				note TEXT NOT NULL
			)`);
			ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS crawls_slug ON crawls (slug, at)');
			ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS queue (slug TEXT PRIMARY KEY, queued_at INTEGER NOT NULL)');
			ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS pending_alerts (slug TEXT PRIMARY KEY, html TEXT NOT NULL)');
			ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS watch_dealers (slug TEXT PRIMARY KEY, dealer_ids TEXT NOT NULL, found_at INTEGER NOT NULL, alerting INTEGER NOT NULL DEFAULT 0)');
			ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS watch_checks (slug TEXT NOT NULL, at INTEGER NOT NULL, ours INTEGER NOT NULL, theirs INTEGER, note TEXT NOT NULL)');
			ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS watch_checks_slug ON watch_checks (slug, at)');
			ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS watch_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
			ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS crawl_jobs (
				slug TEXT PRIMARY KEY,
				status TEXT NOT NULL,
				trigger TEXT NOT NULL,
				started_at INTEGER NOT NULL,
				updated_at INTEGER NOT NULL,
				pages_done INTEGER NOT NULL,
				pages_total INTEGER NOT NULL,
				vehicles_found INTEGER NOT NULL,
				note TEXT NOT NULL,
				alert_now INTEGER NOT NULL,
				lock_until INTEGER NOT NULL,
				state TEXT NOT NULL
			)`);
			const counting = ctx.storage.sql.exec<{ value: string }>(`SELECT value FROM watch_meta WHERE key = 'count_mode'`).toArray()[0]?.value;
			if (counting !== WATCH_COUNT_MODE) {
				ctx.storage.sql.exec('DELETE FROM watch_checks');
				ctx.storage.sql.exec('UPDATE watch_dealers SET alerting = 0');
				ctx.storage.sql.exec(`INSERT OR REPLACE INTO watch_meta (key, value) VALUES ('count_mode', ?)`, WATCH_COUNT_MODE);
			}
		});
	}

	/** The nightly run: every dealer, one after another. */
	async startNightly(): Promise<number> {
		const now = Date.now();
		for (const d of SCHEDULED_DEALERS) this.ctx.storage.sql.exec('INSERT OR IGNORE INTO queue (slug, queued_at) VALUES (?, ?)', d.slug, now);
		await this.ctx.storage.setAlarm(now);
		return SCHEDULED_DEALERS.length;
	}

	/** Queues dealers that were never crawled or whose inventory has gone stale. Called by the 10 minute cron. */
	async catchUp(): Promise<string[]> {
		const now = Date.now();
		const queued: string[] = [];
		for (const d of SCHEDULED_DEALERS) {
			const last = this.lastCrawl(d.slug);
			const good = this.lastGood(d.slug);
			const due = !last || ((!good || now - good.at > STALE_MS) && now - last.at > RETRY_GAP_MS);
			if (!due) continue;
			this.ctx.storage.sql.exec('INSERT OR IGNORE INTO queue (slug, queued_at) VALUES (?, ?)', d.slug, now);
			queued.push(d.slug);
		}
		if (queued.length && (await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(now);
		await this.checkFeeds(now);
		await this.watch(now);
		return queued;
	}

	/**
	 * Compares each dealer's vehicle count with the count Auto.dev lists for the same dealer, once a day after the
	 * night's crawls. Mat gets one email when a dealer's count first falls well short of Auto.dev's, and not again
	 * until the counts line up and then drift apart again. Does nothing without the AUTODEV_API_KEY secret.
	 */
	private async watch(now: number): Promise<void> {
		const key = this.env.AUTODEV_API_KEY;
		if (!key || centralHour(now) < WATCH_FROM_HOUR) return;
		let alerted = false;
		for (const dealer of INVENTORY_DEALERS) {
			const last = this.ctx.storage.sql.exec<{ at: number }>('SELECT at FROM watch_checks WHERE slug = ? ORDER BY at DESC LIMIT 1', dealer.slug).toArray()[0];
			if (last && now - last.at < WATCH_GAP_MS) continue;
			if (!this.lastGood(dealer.slug)) continue;
			alerted = (await this.watchDealer(dealer, key, now)) || alerted;
		}
		if (alerted) await this.sendAlerts();
	}

	/** One dealer's comparison. True when it queued an alert. */
	private async watchDealer(dealer: InventoryDealer, key: string, now: number): Promise<boolean> {
		const ours = this.ctx.storage.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM vehicles WHERE slug = ?', dealer.slug).one().n;
		let state = this.ctx.storage.sql.exec<WatchRow>('SELECT * FROM watch_dealers WHERE slug = ?', dealer.slug).toArray()[0] ?? null;
		let theirs: number | null = null;
		let note = '';
		try {
			if (!state || !state.dealer_ids || now - state.found_at > WATCH_REDISCOVER_MS) {
				const vins = this.ctx.storage.sql
					.exec<{ vin: string }>(`SELECT json_extract(data, '$.vin') AS vin FROM vehicles WHERE slug = ? AND length(json_extract(data, '$.vin')) = 17 ORDER BY random() LIMIT ?`, dealer.slug, WATCH_SAMPLE_VINS)
					.toArray()
					.map(r => r.vin);
				const ids = await dealerIdsForVins(key, vins);
				this.ctx.storage.sql.exec(
					'INSERT INTO watch_dealers (slug, dealer_ids, found_at, alerting) VALUES (?, ?, ?, ?) ON CONFLICT(slug) DO UPDATE SET dealer_ids = excluded.dealer_ids, found_at = excluded.found_at',
					dealer.slug,
					ids.join(','),
					now,
					state?.alerting ?? 0
				);
				state = { slug: dealer.slug, dealer_ids: ids.join(','), found_at: now, alerting: state?.alerting ?? 0 };
			}
			if (state.dealer_ids) theirs = await listingCount(key, state.dealer_ids.split(','));
			else note = `Auto.dev lists none of ${WATCH_SAMPLE_VINS} sampled VINs`;
		} catch (error) {
			note = error instanceof Error ? error.message : String(error);
		}

		const history = this.ctx.storage.sql
			.exec<{ ours: number; theirs: number }>('SELECT ours, theirs FROM watch_checks WHERE slug = ? AND at > ? AND theirs >= ?', dealer.slug, now - WATCH_HISTORY_MS, WATCH_MIN_THEIRS)
			.toArray();
		let short = false;
		if (theirs !== null && theirs >= WATCH_MIN_THEIRS) {
			const ratio = ours / theirs;
			const usual = history.length >= WATCH_MIN_HISTORY ? median(history.map(h => h.ours / h.theirs)) : null;
			short = usual !== null && ratio < usual * WATCH_SHARE_OF_USUAL;
			note = usual === null ? `${ours} here vs ${theirs} on Auto.dev (learning the usual ratio)` : `${ours} here vs ${theirs} on Auto.dev (usually ${Math.round(usual * 100)}% of theirs)`;
		}
		this.ctx.storage.sql.exec('INSERT INTO watch_checks (slug, at, ours, theirs, note) VALUES (?, ?, ?, ?, ?)', dealer.slug, now, ours, theirs, note.slice(0, 500));
		this.ctx.storage.sql.exec('DELETE FROM watch_checks WHERE slug = ? AND at < ?', dealer.slug, now - 4 * WATCH_HISTORY_MS);

		if (theirs === null) return false;
		const wasAlerting = (state?.alerting ?? 0) === 1;
		this.ctx.storage.sql.exec('UPDATE watch_dealers SET alerting = ? WHERE slug = ?', short ? 1 : 0, dealer.slug);
		if (!short || wasAlerting) return false;
		this.ctx.storage.sql.exec(
			'INSERT OR REPLACE INTO pending_alerts (slug, html) VALUES (?, ?)',
			`watch:${dealer.slug}`,
			`<p><b>${escape(dealer.name)}</b> inventory looks short: ${escape(note)}. Auto.dev reads the dealer's website on its own, so a count this far below theirs usually means our crawl or feed is missing cars. Check the status page and the site: <a href="${escape(dealer.inventory_url)}">${escape(dealer.inventory_url)}</a></p>`
		);
		return true;
	}

	/**
	 * Records a failure for every feed dealer whose last good file is older than STALE_MS, at most once per
	 * RETRY_GAP_MS, so a stopped export alerts like a failed crawl. Dealers that never sent a file are left alone.
	 */
	private async checkFeeds(now: number): Promise<void> {
		for (const d of FEED_DEALERS) {
			const good = this.lastGood(d.slug);
			const last = this.lastCrawl(d.slug);
			if (!good || !last || now - good.at <= STALE_MS || now - last.at <= RETRY_GAP_MS) continue;
			const hours = Math.round((now - good.at) / HOUR_MS);
			await this.applyCrawl(d, now, { ok: false, error: `no inventory feed file received for ${hours} hours; kept the last list` });
		}
	}

	async alarm(): Promise<void> {
		const next = this.ctx.storage.sql.exec<{ slug: string }>('SELECT slug FROM queue ORDER BY queued_at, slug LIMIT 1').toArray()[0];
		if (!next) return;
		this.ctx.storage.sql.exec('DELETE FROM queue WHERE slug = ?', next.slug);
		const dealer = inventoryDealer(next.slug);
		if (dealer) await this.crawl(dealer, false);
		const more = this.ctx.storage.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM queue').one().n;
		if (more > 0) await this.ctx.storage.setAlarm(Date.now() + NEXT_DEALER_DELAY_MS);
		else await this.sendAlerts();
	}

	/**
	 * Starts a browser-driven crawl, or returns the job already running for that dealer. Live inventory is left alone
	 * until the last batch finishes and passes the sanity checks.
	 */
	async startJob(dealer: InventoryDealer, trigger: string, alertNow = true): Promise<CrawlJob> {
		const existing = this.jobRow(dealer.slug);
		if (existing && (existing.status === 'queued' || existing.status === 'running')) return toJob(existing);
		const now = Date.now();
		this.ctx.storage.sql.exec(
			`INSERT OR REPLACE INTO crawl_jobs (slug, status, trigger, started_at, updated_at, pages_done, pages_total, vehicles_found, note, alert_now, lock_until, state)
			 VALUES (?, 'queued', ?, ?, ?, 0, 0, 0, 'queued', ?, 0, '')`,
			dealer.slug,
			trigger,
			now,
			now,
			alertNow ? 1 : 0
		);
		const row = this.jobRow(dealer.slug);
		if (!row) throw new Error(`could not start a crawl for ${dealer.slug}`);
		return toJob(row);
	}

	async startJobs(dealers: readonly InventoryDealer[], trigger: string): Promise<CrawlJob[]> {
		const jobs: CrawlJob[] = [];
		for (const [i, dealer] of dealers.entries()) jobs.push(await this.startJob(dealer, trigger, i === dealers.length - 1));
		return jobs;
	}

	/** Claims the next batch for a dealer. `busy` means another HTTP request is already reading that batch. */
	async claimBatch(slug: string): Promise<ClaimedBatch | null> {
		const row = this.jobRow(slug);
		if (!row || (row.status !== 'queued' && row.status !== 'running')) return null;
		const now = Date.now();
		if (row.lock_until > now) return { slug, alert_now: row.alert_now === 1, state: row.state, busy: true };
		this.ctx.storage.sql.exec(`UPDATE crawl_jobs SET status = 'running', lock_until = ?, updated_at = ? WHERE slug = ?`, now + BATCH_LOCK_MS, now, slug);
		return { slug, alert_now: row.alert_now === 1, state: row.state, busy: false };
	}

	async saveProgress(slug: string, pagesDone: number, pagesTotal: number, vehiclesFound: number, note: string, state: string): Promise<CrawlJob> {
		const now = Date.now();
		this.ctx.storage.sql.exec(
			`UPDATE crawl_jobs SET pages_done = ?, pages_total = ?, vehicles_found = ?, note = ?, state = ?, lock_until = 0, updated_at = ? WHERE slug = ?`,
			pagesDone,
			pagesTotal,
			vehiclesFound,
			note.slice(0, 500),
			state,
			now,
			slug
		);
		const row = this.jobRow(slug);
		if (!row) throw new Error(`crawl job ${slug} disappeared`);
		return toJob(row);
	}

	async finishJob(dealer: InventoryDealer, outcome: CrawlOutcome, alertNow: boolean): Promise<{ job: CrawlJob; summary: CrawlSummary }> {
		const summary = await this.applyCrawl(dealer, Date.now(), outcome, alertNow);
		const now = Date.now();
		this.ctx.storage.sql.exec(
			`UPDATE crawl_jobs SET status = ?, pages_done = CASE WHEN pages_total > 0 THEN pages_total ELSE pages_done END, vehicles_found = ?, note = ?, lock_until = 0, updated_at = ?, state = '' WHERE slug = ?`,
			summary.status === 'failed' ? 'failed' : 'done',
			summary.count,
			summary.note || summary.status,
			now,
			dealer.slug
		);
		const row = this.jobRow(dealer.slug);
		if (!row) throw new Error(`crawl job ${dealer.slug} disappeared`);
		return { job: toJob(row), summary };
	}

	async job(slug: string): Promise<CrawlJob | null> {
		const row = this.jobRow(slug);
		return row ? toJob(row) : null;
	}

	private jobRow(slug: string): JobRow | null {
		return this.ctx.storage.sql.exec<JobRow>('SELECT * FROM crawl_jobs WHERE slug = ?', slug).toArray()[0] ?? null;
	}

	/** Crawls one dealer now and applies the result. `alertNow` sends any alert at once instead of with the rest of the run. */
	async crawl(dealer: InventoryDealer, alertNow = true): Promise<CrawlSummary> {
		const at = Date.now();
		let outcome: CrawlOutcome;
		try {
			outcome = { ok: true, result: await crawlDealer(dealer, this.workerGet) };
		} catch (error) {
			outcome = { ok: false, error: error instanceof Error ? error.message : String(error) };
		}
		return this.applyCrawl(dealer, at, outcome, alertNow);
	}

	/**
	 * Applies a crawl's outcome to the dealer's list: replaces it, keeps the old one when the read looks broken, or
	 * records the failure. Also used by the browser run, which reads the pages in the Worker and hands the result here.
	 */
	async applyCrawl(dealer: InventoryDealer, at: number, outcome: CrawlOutcome, alertNow = true): Promise<CrawlSummary> {
		const before = this.lastCrawl(dealer.slug);
		const previous = this.ctx.storage.sql.exec<{ id: string; first_seen: number; data: string }>('SELECT id, first_seen, data FROM vehicles WHERE slug = ?', dealer.slug).toArray();
		let row: CrawlRow;
		if (outcome.ok) {
			const result = outcome.result;
			const fresh = new Map<string, Vehicle>();
			for (const v of result.vehicles) if (!fresh.has(v.id)) fresh.set(v.id, v);
			const unread = new Set(result.unread_ids ?? []);
			for (const p of previous) if (unread.has(p.id) && !fresh.has(p.id)) fresh.set(p.id, JSON.parse(p.data) as Vehicle);
			const count = fresh.size;
			const shortOfSite = result.site_total && count < result.site_total * 0.9 ? `read ${count} of the ${result.site_total} the site lists` : '';
			const tooFew = count === 0 || (previous.length >= MIN_COUNT_FOR_SHARE_CHECK && count < previous.length * MIN_SHARE_OF_PREVIOUS);
			if (tooFew) {
				row = {
					slug: dealer.slug,
					at,
					status: 'kept_previous',
					count: previous.length,
					added: 0,
					removed: 0,
					site_total: result.site_total,
					note: `found ${count} vehicles (was ${previous.length}); kept yesterday's list${shortOfSite ? `, ${shortOfSite}` : ''}`
				};
			} else {
				const before = new Map(previous.map(p => [p.id, p.first_seen]));
				let added = 0;
				this.ctx.storage.transactionSync(() => {
					this.ctx.storage.sql.exec('DELETE FROM vehicles WHERE slug = ?', dealer.slug);
					for (const [id, v] of fresh) {
						const firstSeen = before.get(id) ?? at;
						if (!before.has(id)) added++;
						this.ctx.storage.sql.exec('INSERT INTO vehicles (slug, id, first_seen, data) VALUES (?, ?, ?, ?)', dealer.slug, id, firstSeen, JSON.stringify(v));
					}
				});
				const removed = previous.filter(p => !fresh.has(p.id)).length;
				row = { slug: dealer.slug, at, status: 'ok', count, added, removed, site_total: result.site_total, note: shortOfSite };
			}
		} else {
			row = {
				slug: dealer.slug,
				at,
				status: 'failed',
				count: previous.length,
				added: 0,
				removed: 0,
				site_total: null,
				note: outcome.error.slice(0, 500)
			};
		}
		this.record(row);
		if (row.status !== 'ok' && (!before || before.status === 'ok')) {
			this.ctx.storage.sql.exec('INSERT OR REPLACE INTO pending_alerts (slug, html) VALUES (?, ?)', dealer.slug, this.alertHtml(dealer, row));
		}
		if (alertNow) await this.sendAlerts();
		return toSummary(row);
	}

	private record(row: CrawlRow): void {
		this.ctx.storage.sql.exec(
			'INSERT INTO crawls (slug, at, status, count, added, removed, site_total, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
			row.slug,
			row.at,
			row.status,
			row.count,
			row.added,
			row.removed,
			row.site_total,
			row.note
		);
		this.ctx.storage.sql.exec(
			'DELETE FROM crawls WHERE slug = ? AND at NOT IN (SELECT at FROM crawls WHERE slug = ? ORDER BY at DESC LIMIT ?)',
			row.slug,
			row.slug,
			KEEP_CRAWLS
		);
	}

	private alertHtml(dealer: InventoryDealer, row: CrawlRow): string {
		const what = row.status === 'failed' ? 'could not be read' : 'looked wrong, so the previous list was kept';
		return `<p><b>${escape(dealer.name)}</b> inventory ${what}: ${escape(row.note)}<br>The AI agent keeps searching the last good list (${row.count} vehicles). Site: <a href="${escape(dealer.inventory_url)}">${escape(dealer.inventory_url)}</a></p>`;
	}

	/** Sends the alerts collected during a run as one email. */
	private async sendAlerts(): Promise<void> {
		const rows = this.ctx.storage.sql.exec<{ slug: string; html: string }>('SELECT slug, html FROM pending_alerts ORDER BY slug').toArray();
		if (!rows.length) return;
		this.ctx.storage.sql.exec('DELETE FROM pending_alerts');
		const body = `${rows.map(r => r.html).join('')}
			<p>You won't get another email about ${rows.length === 1 ? 'this dealer' : 'these dealers'} until a crawl works and then fails again. Status page: ${escape(this.env.COACH_BASE_URL)}/inventory/setup</p>`;
		const only = rows.length === 1 ? (rows[0]?.slug ?? '') : '';
		const onlyName = inventoryDealer(only.replace(/^watch:/, ''))?.name ?? 'a dealer';
		const subject = !only
			? `Inventory search: ${rows.length} dealer inventories need attention`
			: only.startsWith('watch:')
				? `Inventory search: ${onlyName} count is short of Auto.dev`
				: `Inventory search: ${onlyName} crawl problem`;
		try {
			await notifyMat(this.env, subject, `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">${body}</div>`);
		} catch (error) {
			console.error('inventory alert failed', error);
		}
	}

	private lastCrawl(slug: string): CrawlRow | null {
		return this.ctx.storage.sql.exec<CrawlRow>('SELECT * FROM crawls WHERE slug = ? ORDER BY at DESC LIMIT 1', slug).toArray()[0] ?? null;
	}

	private lastGood(slug: string): CrawlRow | null {
		return this.ctx.storage.sql.exec<CrawlRow>(`SELECT * FROM crawls WHERE slug = ? AND status = 'ok' ORDER BY at DESC LIMIT 1`, slug).toArray()[0] ?? null;
	}

	/** Every vehicle a dealer has now, with when the crawl first saw it. */
	async vehicles(slug: string): Promise<{ vehicles: StoredVehicle[]; updated_at: string | null }> {
		const rows = this.ctx.storage.sql.exec<{ first_seen: number; data: string }>('SELECT first_seen, data FROM vehicles WHERE slug = ?', slug).toArray();
		const good = this.lastGood(slug);
		return {
			vehicles: rows.map(r => ({ ...(JSON.parse(r.data) as Vehicle), first_seen: new Date(r.first_seen).toISOString() })),
			updated_at: good ? new Date(good.at).toISOString() : null
		};
	}

	/** Page requests made by the Worker through InventoryFetcher, which the dealer sites accept (see fetcher.ts). */
	private readonly workerGet: PageGet = (url, headers) => this.env.INVENTORY_FETCHER.get(url, headers);

	/** The admin probe run from this object, once with its own requests and once through the Worker, as the crawl does. */
	async probe(dealer: InventoryDealer): Promise<{ direct: ProbeReport; via_worker: ProbeReport }> {
		return { direct: await probeDealer(dealer, directGet), via_worker: await probeDealer(dealer, this.workerGet) };
	}

	async status(): Promise<DealerStatus[]> {
		return INVENTORY_DEALERS.map(d => {
			const counts = this.ctx.storage.sql
				.exec<{ n: number; no_price: number }>(
					`SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN json_extract(data, '$.price') IS NULL THEN 1 ELSE 0 END), 0) AS no_price FROM vehicles WHERE slug = ?`,
					d.slug
				)
				.one();
			const recent = this.ctx.storage.sql.exec<CrawlRow>('SELECT * FROM crawls WHERE slug = ? ORDER BY at DESC LIMIT 7', d.slug).toArray().map(toSummary);
			const good = this.lastGood(d.slug);
			const check = this.ctx.storage.sql.exec<WatchCheck>('SELECT at, ours, theirs, note FROM watch_checks WHERE slug = ? ORDER BY at DESC LIMIT 1', d.slug).toArray()[0];
			const watching = this.ctx.storage.sql.exec<{ alerting: number }>('SELECT alerting FROM watch_dealers WHERE slug = ?', d.slug).toArray()[0];
			const job = this.jobRow(d.slug);
			return {
				slug: d.slug,
				name: d.name,
				location_id: d.location_id,
				platform: d.platform,
				crawl_trigger: d.crawl_trigger,
				inventory_url: d.inventory_url,
				vehicles: counts.n,
				no_price: counts.no_price,
				last_crawl: recent[0] ?? null,
				last_good_crawl: good ? new Date(good.at).toISOString() : null,
				recent,
				autodev: check ? { at: new Date(check.at).toISOString(), ours: check.ours, theirs: check.theirs, alerting: watching?.alerting === 1, note: check.note } : null,
				crawl_job: job && (job.status === 'queued' || job.status === 'running') ? toJob(job) : null
			};
		});
	}
}
