/**
 * InventoryFetcher: fetches dealer pages through a service binding to this Worker.
 * Sites behind Overfuel and DealerInspire answer a Durable Object's own requests with 403 and the Worker's with 200,
 * under the same bot name and headers, so the crawl's page requests are made here. The scheduled crawl also fetches
 * from the Worker's own handlers (cron and HTTP), which is the path that succeeded for the browser-started run.
 */
import { WorkerEntrypoint } from 'cloudflare:workers';
import type { Env } from './types';
import { directGet, type FetchedPage } from './crawl';

export class InventoryFetcher extends WorkerEntrypoint<Env> {
	async get(url: string, headers: Record<string, string>): Promise<FetchedPage> {
		return directGet(url, headers);
	}
}
