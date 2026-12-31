import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEALERINSPIRE_MAX_UNREADABLE, finishDealerInspire, type InspireProgress } from '../src/crawl.ts';
import { CRAWL_DEALERS, inventoryDealer } from '../src/dealers.ts';

const vehicle = (id: string) => ({
	id,
	vin: id,
	stock: id,
	year: 2020,
	make: 'Ford',
	model: 'F-150',
	trim: '',
	title: '2020 Ford F-150',
	condition: 'used' as const,
	body: 'Truck' as const,
	price: 25000,
	miles: 10000,
	color: 'White',
	drivetrain: '4WD',
	url: `https://example.com/inventory/${id}`
});

describe('inventory crawl jobs', () => {
	it('includes every crawled dealer in the nightly server schedule', () => {
		assert.deepEqual(
			CRAWL_DEALERS.map(d => d.slug),
			['redemption', 'wildcat', 'jayhodgeford', 'mccloskey', 'coastal']
		);
		assert.equal(inventoryDealer('jayhodgeford')?.platform, 'dealerinspire');
	});

	it('keeps yesterday\'s list when more than 20% of DealerInspire pages are unreadable', () => {
		const urls = Array.from({ length: 10 }, (_, i) => `https://example.com/inventory/${i}`);
		const progress: InspireProgress = {
			urls,
			cursor: 10,
			vehicles: [vehicle('1FTFW1E50LFA00001'), vehicle('1FTFW1E50LFA00002')],
			unreadable: ['a', 'b', 'c'],
			unread_ids: []
		};
		assert.ok(progress.unreadable.length > urls.length * DEALERINSPIRE_MAX_UNREADABLE);
		assert.throws(() => finishDealerInspire(progress), /could not be read/);
	});

	it('publishes a DealerInspire read that stays within the unreadable limit', () => {
		const urls = Array.from({ length: 10 }, (_, i) => `https://example.com/inventory/${i}`);
		const progress: InspireProgress = {
			urls,
			cursor: 10,
			vehicles: [vehicle('1FTFW1E50LFA00001')],
			unreadable: ['a', 'b'],
			unread_ids: ['1FTFW1E50LFA00003']
		};
		const result = finishDealerInspire(progress);
		assert.equal(result.vehicles.length, 1);
		assert.equal(result.site_total, 10);
		assert.deepEqual(result.unread_ids, ['1FTFW1E50LFA00003']);
	});
});
