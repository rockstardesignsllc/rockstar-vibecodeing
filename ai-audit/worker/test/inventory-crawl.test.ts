import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEALERINSPIRE_BATCH, DEALERINSPIRE_MAX_UNREADABLE, backoffMs, finishDealerInspire, isRetryableStatus, type InspireProgress } from '../src/inventory/crawl.ts';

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

describe('inventory crawl batches', () => {
	it('reads 15 to 30 DealerInspire pages per HTTP batch', () => {
		assert.ok(DEALERINSPIRE_BATCH >= 15 && DEALERINSPIRE_BATCH <= 30);
	});

	it('retries 429 and 5xx, and stops on 403 and 404', () => {
		assert.equal(isRetryableStatus(429), true);
		assert.equal(isRetryableStatus(503), true);
		assert.equal(isRetryableStatus(403), false);
		assert.equal(isRetryableStatus(404), false);
		assert.equal(backoffMs(0, 2500), 2500);
		assert.equal(backoffMs(2, null), 4000);
	});

	it('keeps yesterday\'s list when more than 20% of DealerInspire pages are unreadable', () => {
		const urls = Array.from({ length: 10 }, (_, i) => `https://example.com/inventory/${i}`);
		const progress: InspireProgress = {
			urls,
			cursor: 10,
			vehicles: [vehicle('1FTFW1E50LFA00001')],
			unreadable: ['a', 'b', 'c'],
			unread_ids: []
		};
		assert.ok(progress.unreadable.length > urls.length * DEALERINSPIRE_MAX_UNREADABLE);
		assert.throws(() => finishDealerInspire(progress), /could not be read/);
	});
});
