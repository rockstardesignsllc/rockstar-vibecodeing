/**
 * Rockstar inventory Worker. Serves the same /inventory routes the Call Coach Worker used to, holds InventoryDesk,
 * and runs the nightly crawl on its own schedule so no browser tab is required.
 */
import { InventoryFetcher } from './fetcher';
import { InventoryDesk } from './store';
import { handleInventory } from './routes';
import { inventoryDesk } from './store';
import { runCrawlTicks } from './job';
import type { Env } from './types';

export { InventoryDesk, InventoryFetcher };

const EVERY_MINUTE = '* * * * *';
const EVERY_TEN_MINUTES = '*/10 * * * *';
const NIGHTLY_INVENTORY_HOUR = 1;

const centralHour = (time: number): number =>
	Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date(time)));

const json = (status: number, body: object): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		const parts = url.pathname.split('/').filter(Boolean);
		if (request.method === 'GET' && parts.length === 0) return json(200, { ok: true, service: 'rockstar-inventory' });
		if (parts[0] === 'inventory') return handleInventory(request, env, ctx, parts.slice(1), url);
		return json(404, { error: 'not found' });
	},

	async scheduled(controller: ScheduledController, env: Env): Promise<void> {
		if (controller.cron === EVERY_TEN_MINUTES) await inventoryDesk(env).catchUp();
		if (controller.cron === EVERY_MINUTE || controller.cron === EVERY_TEN_MINUTES) {
			await runCrawlTicks(env, controller.cron === EVERY_MINUTE ? 45_000 : 20_000);
			return;
		}
		// The nightly inventory crawl is scheduled at both 06:00 and 07:00 UTC; only the one that is 1 AM in Chicago runs.
		if (centralHour(controller.scheduledTime) === NIGHTLY_INVENTORY_HOUR) {
			await inventoryDesk(env).startNightly();
			await runCrawlTicks(env, 12 * 60 * 1000);
		}
	}
} satisfies ExportedHandler<Env>;
