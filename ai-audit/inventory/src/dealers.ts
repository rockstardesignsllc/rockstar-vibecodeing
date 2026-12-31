import type { InventoryDealer } from './types';

/**
 * Every dealership whose AI agent gets live inventory search. Adding a dealer is one entry here: pick the platform
 * its website runs on (look for "Powered by" in the footer, or the image host), the full inventory list path, and the
 * page shoppers should be sent to. The nightly crawl picks it up on the next run, and a dealer that has never been
 * crawled is crawled within 10 minutes of the deploy. `crawl_trigger` "browser" is kept for dealers whose sites used
 * to need a browser-started Worker request; those crawls now run on the same server schedule as the others.
 */
export const INVENTORY_DEALERS: readonly InventoryDealer[] = [
	{
		slug: 'redemption',
		name: 'Redemption Auto Sales',
		location_id: 'gocUhUIqlLQsGwJwv5Vq',
		platform: 'dealercarsearch',
		origin: 'https://200autos.com',
		list_path: '/newandusedcars',
		inventory_url: 'https://200autos.com/newandusedcars?clearall=1',
		crawl_trigger: 'schedule'
	},
	{
		slug: 'wildcat',
		name: 'Wildcat Used Cars',
		location_id: '6205zrhddscNmdtODZ0P',
		platform: 'dealercarsearch',
		origin: 'https://wildcatusedcars.com',
		list_path: '/inventory',
		inventory_url: 'https://wildcatusedcars.com/inventory',
		crawl_trigger: 'schedule'
	},
	{
		slug: 'jayhodgeford',
		name: 'Jay Hodge Ford of Morrilton',
		location_id: 'eQCzlstkp9v6T7fTS2oP',
		platform: 'dealerinspire',
		origin: 'https://www.jayhodgefordofmorrilton.com',
		list_path: '/dealer-inspire-inventory/inventory_sitemap',
		inventory_url: 'https://www.jayhodgefordofmorrilton.com/used-vehicles/',
		crawl_trigger: 'browser'
	},
	{
		slug: 'mccloskey',
		name: 'McCloskey Motors',
		location_id: 'XHhqB7GSFISKbtGKnou9',
		platform: 'csv',
		origin: 'https://bigjoeauto.com',
		list_path: '/used-cars-colorado-springs',
		inventory_url: 'https://bigjoeauto.com/used-cars-colorado-springs',
		csv_urls: [
			'https://static.overfuel.com/syndication/overfuel/mccloskey-big-joe-auto.csv',
			'https://static.overfuel.com/syndication/overfuel/mccloskey-truck-town-licensed-as-mccloskey-motors-inc-.csv'
		],
		crawl_trigger: 'browser'
	},
	{
		slug: 'coastal',
		name: 'Coastal Auto Group',
		location_id: '3kNWnIl2MfSAG7BV7a8W',
		platform: 'csv',
		origin: 'https://972cars.com',
		list_path: '/inventory',
		inventory_url: 'https://972cars.com/inventory',
		csv_urls: ['https://static.overfuel.com/syndication/overfuel/coastal-auto-group-foley.csv'],
		crawl_trigger: 'browser'
	}
];

export const inventoryDealer = (slug: string): InventoryDealer | null => INVENTORY_DEALERS.find(d => d.slug === slug) ?? null;

/** Dealers whose inventory system uploads a feed file instead of being crawled. */
export const FEED_DEALERS: readonly InventoryDealer[] = INVENTORY_DEALERS.filter(d => d.crawl_trigger === 'feed');

/** Dealers the nightly server schedule crawls, including the ones that used to need a browser tab. */
export const CRAWL_DEALERS: readonly InventoryDealer[] = INVENTORY_DEALERS.filter(d => d.crawl_trigger !== 'feed');

/** Dealers whose crawl the admin's browser used to start each night. browser-run still starts these as background jobs. */
export const BROWSER_RUN_DEALERS: readonly InventoryDealer[] = INVENTORY_DEALERS.filter(d => d.crawl_trigger === 'browser');
