import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { backoffMs, isRetryableStatus } from '../src/crawl.ts';

describe('crawl fetch retries', () => {
	it('retries 429 and 5xx, and stops on 403 and 404', () => {
		assert.equal(isRetryableStatus(429), true);
		assert.equal(isRetryableStatus(500), true);
		assert.equal(isRetryableStatus(503), true);
		assert.equal(isRetryableStatus(403), false);
		assert.equal(isRetryableStatus(404), false);
		assert.equal(isRetryableStatus(200), false);
	});

	it('honors Retry-After and otherwise backs off exponentially', () => {
		assert.equal(backoffMs(0, 2500), 2500);
		assert.equal(backoffMs(0, null), 1000);
		assert.equal(backoffMs(1, null), 2000);
		assert.equal(backoffMs(2, null), 4000);
		assert.equal(backoffMs(5, null), 16000);
	});
});
