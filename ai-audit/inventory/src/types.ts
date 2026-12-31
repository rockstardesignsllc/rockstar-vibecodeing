import type { InventoryFetcher } from './fetcher';
import type { InventoryDesk } from './store';

export interface Env {
	/** Every dealer's live inventory and the crawl jobs (one instance, named "us"). */
	INVENTORY_DESK: DurableObjectNamespace<InventoryDesk>;
	/** This Worker's InventoryFetcher entrypoint, kept for the admin probe. */
	INVENTORY_FETCHER: Service<InventoryFetcher>;
	ADMIN_KEY?: string;
	HIGHLEVEL_TOKEN?: string;
	HIGHLEVEL_LOCATION_ID: string;
	/** Public address used in MCP, search, feed and setup links. */
	COACH_BASE_URL: string;
	/** Auto.dev API key for the daily inventory count check. Unset = no check. */
	AUTODEV_API_KEY?: string;
}

/**
 * Where the nightly crawler reads a dealer's inventory: one of the website platforms, or "csv" for CSV files the
 * dealer's vendor publishes at fixed links (`csv_urls`).
 */
export type Platform = 'dealercarsearch' | 'dealerinspire' | 'overfuel' | 'csv';

export interface InventoryDealer {
	/** Short public name used in the tool URLs, for example "redemption". */
	slug: string;
	name: string;
	/** HighLevel sub-account the dealer's AI agent lives in. */
	location_id: string;
	platform: Platform;
	/** Site origin, for example https://200autos.com */
	origin: string;
	/** Path of the full inventory list (all pages, no filters), for example /newandusedcars */
	list_path: string;
	/** Where the AI agent sends shoppers to browse everything. */
	inventory_url: string;
	/** For platform "csv": the vendor's CSV links, one per site, read with feed.ts and joined into one list. */
	csv_urls?: readonly string[];
	/**
	 * Who starts the dealer's crawl. "schedule": the Worker's own 1 AM run, continued by the every-minute cron until
	 * the dealer is done. "browser": kept so an old nightly automation that still posts browser-run starts a background
	 * job instead of holding a tab open. "feed": nobody crawls; the dealer's inventory system uploads a CSV file
	 * to the Rockstar FTP inbox, which posts it to POST /inventory/feed/<dealer>/<token> (feed.ts). Any dealer may send a
	 * feed file; "feed" only means nothing else updates the list.
	 */
	crawl_trigger: 'schedule' | 'browser' | 'feed';
}

export type Condition = 'new' | 'used' | 'certified';

export const BODY_TYPES = ['Sedan', 'Coupe', 'Convertible', 'Hatchback', 'Wagon', 'SUV', 'Truck', 'Van'] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export interface Vehicle {
	/** VIN when the site shows one, else the site's own listing id. */
	id: string;
	vin: string;
	stock: string;
	year: number;
	make: string;
	model: string;
	trim: string;
	title: string;
	condition: Condition;
	body: BodyType | '';
	/** Null when the site lists no price. */
	price: number | null;
	miles: number | null;
	color: string;
	drivetrain: string;
	url: string;
}

export interface StoredVehicle extends Vehicle {
	/** When the nightly crawl first saw this vehicle, ISO time. */
	first_seen: string;
}

/** A crawl's outcome as handed to InventoryDesk: the vehicles read, or why the read failed. */
export type CrawlOutcome = { ok: true; result: CrawlResult } | { ok: false; error: string };

export interface CrawlResult {
	vehicles: Vehicle[];
	/** The vehicle count the site itself reports, when it shows one. */
	site_total: number | null;
	pages: number;
	/**
	 * Vehicles the site still lists whose own page couldn't be read this run (a timeout or a one-off error). Their
	 * stored records are kept, so a page that fails to load doesn't drop a car that is still for sale.
	 */
	unread_ids?: readonly string[];
}

export type CrawlStatus = 'ok' | 'kept_previous' | 'failed';

export interface CrawlSummary {
	slug: string;
	at: string;
	status: CrawlStatus;
	count: number;
	added: number;
	removed: number;
	site_total: number | null;
	note: string;
}

export type CrawlJobStatus = 'queued' | 'running' | 'done' | 'failed';

export interface CrawlJob {
	slug: string;
	status: CrawlJobStatus;
	trigger: string;
	started_at: string;
	updated_at: string;
	pages_done: number;
	pages_total: number;
	vehicles_found: number;
	note: string;
}
