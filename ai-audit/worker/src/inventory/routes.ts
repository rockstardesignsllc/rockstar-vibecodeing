/**
 * Live inventory search for dealers' AI agents.
 *   POST /inventory/mcp/<dealer>/<token>             MCP server for HighLevel Conversation AI (Settings > MCP Servers)
 *   GET  /inventory/search/<dealer>/<token>?query=   the same search as plain JSON {text, total}, for a custom action
 *   GET  /inventory/setup                            status page: counts, last crawls, links to copy, a test search
 *   GET  /inventory/admin/status                     every dealer's counts and recent crawls, with its links (x-admin-key)
 *   POST /inventory/admin/crawl/<dealer>             starts or resumes a crawl job (x-admin-key)
 *   POST /inventory/admin/crawl/<dealer>/next        reads the next short batch for that job (x-admin-key)
 *   POST /inventory/admin/browser-run                starts crawl jobs for every crawl_trigger "browser" dealer (x-admin-key)
 *   GET  /inventory/admin/vehicles/<dealer>          the stored vehicles (x-admin-key)
 *   POST /inventory/admin/probe/<dealer>             what the dealer's site answers the Worker, per client name (x-admin-key)
 *   POST /inventory/feed/<dealer>/<feed token>       a crawl_trigger "feed" dealer's inventory file (CSV body), from the FTP inbox
 *
 * A dealer's tokens are derived from ADMIN_KEY, so there is no extra secret to set up and the links show on the status
 * page. Dealers are listed in dealers.ts; the crawl itself is in store.ts and crawl.ts.
 */
import { sameText } from '../admin';
import type { Env } from '../types';
import SETUP_PAGE from '../../../pages/inventory-setup.html';
import { BROWSER_RUN_DEALERS, INVENTORY_DEALERS, inventoryDealer } from './dealers';
import { runNextBatch } from './batch';
import { directGet, probeDealer } from './crawl';
import { readFeed } from './feed';
import { handleMcp } from './mcp';
import { inventoryDesk } from './store';
import { runTool } from './tools';
import type { CrawlOutcome, InventoryDealer } from './types';

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export { inventoryDesk };

/**
 * A dealer's access token: the first 32 hex characters of HMAC-SHA256(ADMIN_KEY, "<purpose>:<slug>"). Purpose
 * "inventory" guards the tool URLs and "inventory-feed" the feed upload URL, so the agent's URL can't overwrite stock.
 */
export async function dealerToken(env: Env, slug: string, purpose: 'inventory' | 'inventory-feed' = 'inventory'): Promise<string | null> {
	if (!env.ADMIN_KEY) return null;
	const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.ADMIN_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
	const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${purpose}:${slug}`));
	return [...new Uint8Array(mac)]
		.slice(0, 16)
		.map(b => b.toString(16).padStart(2, '0'))
		.join('');
}

async function authorizedDealer(env: Env, slug: string, token: string, purpose: 'inventory' | 'inventory-feed' = 'inventory'): Promise<InventoryDealer | null> {
	const dealer = inventoryDealer(slug);
	const expected = dealer ? await dealerToken(env, dealer.slug, purpose) : null;
	return dealer && expected && token && sameText(token, expected) ? dealer : null;
}

async function links(env: Env, dealer: InventoryDealer): Promise<{ mcp_url: string; search_url: string; feed_url: string | null }> {
	const token = (await dealerToken(env, dealer.slug)) ?? '';
	const feedToken = await dealerToken(env, dealer.slug, 'inventory-feed');
	return {
		mcp_url: `${env.COACH_BASE_URL}/inventory/mcp/${dealer.slug}/${token}`,
		search_url: `${env.COACH_BASE_URL}/inventory/search/${dealer.slug}/${token}`,
		feed_url: feedToken ? `${env.COACH_BASE_URL}/inventory/feed/${dealer.slug}/${feedToken}` : null
	};
}

/** The largest feed file accepted, in bytes. A few thousand vehicles in CSV is well under 1 MB. */
const MAX_FEED_BYTES = 20 * 1024 * 1024;

/**
 * Applies an uploaded feed file as the dealer's whole inventory and reports what was read. Any dealer can send one,
 * so a vendor feed can be checked while the dealer is still crawled; switch it to crawl_trigger "feed" once it runs
 * nightly, or the next crawl replaces the file's list.
 */
async function receiveFeed(request: Request, env: Env, dealer: InventoryDealer): Promise<Response> {
	const declared = Number(request.headers.get('content-length') ?? '0');
	if (declared > MAX_FEED_BYTES) return json(413, { error: 'feed file too large' });
	const text = await request.text();
	if (text.length > MAX_FEED_BYTES) return json(413, { error: 'feed file too large' });
	const at = Date.now();
	const read = readFeed(text, dealer);
	const { columns, missing, skipped, ...result } = read;
	const outcome: CrawlOutcome = read.vehicles.length ? { ok: true, result } : { ok: false, error: `feed file had no readable vehicles (columns: ${columns.join(', ').slice(0, 300)})` };
	const summary = await inventoryDesk(env).applyCrawl(dealer, at, outcome, true);
	return json(200, { ...summary, columns, missing, skipped });
}

async function handleAdmin(request: Request, env: Env, parts: string[]): Promise<Response> {
	const key = request.headers.get('x-admin-key') ?? '';
	if (!env.ADMIN_KEY || !key || !sameText(key, env.ADMIN_KEY)) return json(401, { error: 'admin key required' });
	const desk = inventoryDesk(env);
	if (parts.length === 1 && parts[0] === 'status' && request.method === 'GET') {
		const status = await desk.status();
		const withLinks = await Promise.all(
			status.map(async s => {
				const dealer = inventoryDealer(s.slug);
				return { ...s, ...(dealer ? await links(env, dealer) : {}) };
			})
		);
		return json(200, { dealers: withLinks });
	}
	if (parts.length === 1 && parts[0] === 'browser-run' && request.method === 'POST') {
		const jobs = await desk.startJobs(BROWSER_RUN_DEALERS, 'browser-run');
		return json(202, { started: true, jobs });
	}
	if (parts.length === 1 && parts[0] === 'browser-run' && request.method === 'GET') {
		const jobs = await Promise.all(BROWSER_RUN_DEALERS.map(d => desk.job(d.slug)));
		return json(200, { jobs });
	}
	if (parts.length === 2 && parts[0] === 'browser-run' && parts[1] === 'next' && request.method === 'POST') {
		const jobs = await Promise.all(BROWSER_RUN_DEALERS.map(d => desk.job(d.slug)));
		const next = BROWSER_RUN_DEALERS.find((d, i) => {
			const job = jobs[i];
			return job && (job.status === 'queued' || job.status === 'running');
		});
		if (!next) return json(200, { done: true, jobs });
		try {
			return json(200, { done: false, dealer: next.slug, ...(await runNextBatch(env, next.slug)) });
		} catch (error) {
			return json(409, { error: error instanceof Error ? error.message : String(error) });
		}
	}
	const dealer = inventoryDealer(parts[1] ?? '');
	if (!dealer) return json(404, { error: `unknown dealer; known: ${INVENTORY_DEALERS.map(d => d.slug).join(', ')}` });
	if (parts.length === 2 && parts[0] === 'crawl' && request.method === 'POST' && dealer.crawl_trigger === 'feed') return json(409, { error: `${dealer.name} is fed by file upload, not crawled` });
	if (parts.length === 2 && parts[0] === 'crawl' && request.method === 'POST') {
		const job = await desk.startJob(dealer, 'manual', true);
		return json(202, { started: true, job });
	}
	if (parts.length === 3 && parts[0] === 'crawl' && parts[2] === 'next' && request.method === 'POST') {
		if (dealer.crawl_trigger === 'feed') return json(409, { error: `${dealer.name} is fed by file upload, not crawled` });
		try {
			return json(200, await runNextBatch(env, dealer.slug));
		} catch (error) {
			return json(409, { error: error instanceof Error ? error.message : String(error) });
		}
	}
	if (parts.length === 2 && parts[0] === 'vehicles' && request.method === 'GET') return json(200, await desk.vehicles(dealer.slug));
	if (parts.length === 2 && parts[0] === 'probe' && request.method === 'POST') return json(200, { worker: await probeDealer(dealer, directGet), crawler: await desk.probe(dealer) });
	return json(405, { error: 'method not allowed' });
}

/** Query string or JSON body arguments for the plain search route. */
async function searchArgs(request: Request, url: URL): Promise<Record<string, unknown>> {
	const args: Record<string, unknown> = Object.fromEntries(url.searchParams.entries());
	if (request.method === 'POST') {
		const body = await request.text();
		if (body.length <= 16_000) {
			try {
				const parsed: unknown = JSON.parse(body);
				if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) Object.assign(args, parsed);
			} catch {
				/* a form-style body without JSON falls back to the query string */
			}
		}
	}
	return args;
}

export async function handleInventory(request: Request, env: Env, parts: string[], url: URL): Promise<Response> {
	if (parts.length === 1 && parts[0] === 'setup' && request.method === 'GET') {
		return new Response(SETUP_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
	}
	if (parts[0] === 'admin') return handleAdmin(request, env, parts.slice(1));
	if (parts[0] === 'feed' && parts.length === 3) {
		const dealer = await authorizedDealer(env, parts[1] ?? '', parts[2] ?? '', 'inventory-feed');
		if (!dealer) return json(404, { error: 'not found' });
		if (request.method !== 'POST' && request.method !== 'PUT') return json(405, { error: 'method not allowed' });
		return receiveFeed(request, env, dealer);
	}
	if ((parts[0] === 'mcp' || parts[0] === 'search') && parts.length === 3) {
		const dealer = await authorizedDealer(env, parts[1] ?? '', parts[2] ?? '');
		if (!dealer) return json(404, { error: 'not found' });
		if (parts[0] === 'mcp') return handleMcp(request, inventoryDesk(env), dealer);
		if (request.method !== 'GET' && request.method !== 'POST') return json(405, { error: 'method not allowed' });
		const tool = url.searchParams.get('tool') ?? 'search_inventory';
		const answer = await runTool(inventoryDesk(env), dealer, tool, await searchArgs(request, url));
		return json(answer.isError ? 400 : 200, { text: answer.text });
	}
	return json(404, { error: 'not found' });
}
