import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { firstTouch } from '../src/adf/firsttouch.ts';
import {
	BLANK_OPENER,
	isContactPromise,
	isPreferenceOnlyComment,
	OPENER_SYSTEM,
	openerLine,
	sanitizeOpenerLine
} from '../src/adf/opener.ts';
import type { AdfLead, AdfVehicle } from '../src/adf/types.ts';
import type { Env } from '../src/types.ts';

const unusedEnv = {} as Env;

const emptyVehicle = (): AdfVehicle => ({
	interest: '',
	status: '',
	year: '',
	make: '',
	model: '',
	trim: '',
	vin: '',
	stock: '',
	odometer: '',
	odometer_units: '',
	price: '',
	color: '',
	comments: ''
});

const lead = (overrides: Partial<AdfLead> = {}): AdfLead => ({
	request_date: '',
	lead_id: '',
	provider: 'CARFAX',
	first_name: 'Pat',
	last_name: 'Lee',
	email: 'pat@example.com',
	phone: '',
	phones: [],
	street: '',
	city: '',
	state: '',
	zip: '',
	comments: '',
	timeframe: '',
	vehicle: null,
	trade: null,
	extras: [],
	...overrides
});

describe('preference-only comments', () => {
	it('treats no-phone "don\'t call me" as preference-only', () => {
		assert.equal(isPreferenceOnlyComment("don't call me"), true);
		assert.equal(isPreferenceOnlyComment('Don’t call me'), true);
		assert.equal(isPreferenceOnlyComment('do not call me please'), true);
	});

	it('treats "Text me only please" and similar preference notes as preference-only', () => {
		assert.equal(isPreferenceOnlyComment('Text me only please'), true);
		assert.equal(isPreferenceOnlyComment('text only'), true);
		assert.equal(isPreferenceOnlyComment('no phone calls'), true);
		assert.equal(isPreferenceOnlyComment('email only'), true);
	});

	it('does not treat a real question or vehicle ask as preference-only', () => {
		assert.equal(isPreferenceOnlyComment('Can you email me the Carfax or out-the-door price?'), false);
		assert.equal(isPreferenceOnlyComment('Looking for a used truck, text only'), false);
		assert.equal(isPreferenceOnlyComment('Interested in a 2022 F-150'), false);
		assert.equal(isPreferenceOnlyComment(''), false);
	});
});

describe('openerLine without calling the model', () => {
	it('returns the blank opener for a no-phone "don\'t call me" lead', async () => {
		assert.equal(await openerLine(unusedEnv, 'Jay Hodge Ford', lead({ comments: "don't call me", phone: '' })), BLANK_OPENER);
	});

	it('returns the blank opener for "Text me only please"', async () => {
		assert.equal(await openerLine(unusedEnv, 'Jay Hodge Ford', lead({ comments: 'Text me only please' })), BLANK_OPENER);
	});

	it('returns the blank opener for a blank comment', async () => {
		assert.equal(await openerLine(unusedEnv, 'Jay Hodge Ford', lead({ comments: '   ' })), BLANK_OPENER);
	});

	it('returns empty when the lead names a vehicle', async () => {
		const vehicle = { ...emptyVehicle(), year: '2022', make: 'Ford', model: 'F-150' };
		assert.equal(await openerLine(unusedEnv, 'Jay Hodge Ford', lead({ comments: 'Is this still available?', vehicle })), '');
	});
});

describe('contact-method guard', () => {
	it('keeps helpful answers that send information by email', () => {
		const lines = [
			'Happy to get you the Carfax and out-the-door price by email. What vehicle are you looking at?',
			"I'll email you the Carfax. Are you looking at new or used?",
			'I can send the Carfax over by email. Truck or SUV?',
			'Want me to send details over email or would a visit work better?'
		];
		for (const line of lines) {
			assert.equal(isContactPromise(line), false, line);
			assert.equal(sanitizeOpenerLine(line), line);
		}
	});

	it('catches texting and calling promise variants', () => {
		const lines = [
			"Understood, we'll keep it to text.",
			'No problem, texting works.',
			"I'll send you a text instead.",
			'we will only contact you through text.',
			'Text only, understood.',
			"We'll call you this afternoon.",
			"I won't call you."
		];
		for (const line of lines) {
			assert.equal(sanitizeOpenerLine(line), BLANK_OPENER, line);
		}
	});

	it('drops only the contact-method sentence when a helpful sentence remains', () => {
		assert.equal(
			sanitizeOpenerLine("I'll email you the Carfax. No problem, texting works."),
			"I'll email you the Carfax."
		);
		assert.equal(
			sanitizeOpenerLine('Happy to get you the out-the-door price by email. Text only, understood.'),
			'Happy to get you the out-the-door price by email.'
		);
	});
});

describe('first-touch uses the same opener line in email and text', () => {
	it('puts the no-vehicle opener into both the email and the SMS', () => {
		const message = firstTouch({
			dealer_name: 'Jay Hodge Ford',
			first_name: 'Pat',
			rep_name: 'Alex',
			lead: lead({ comments: "don't call me" }),
			slots: [],
			booking_url: '',
			opener_line: BLANK_OPENER,
			now: Date.parse('2026-12-28T18:00:00Z'),
			time_zone: 'America/Chicago'
		});
		assert.match(message.text, new RegExp(BLANK_OPENER.replace(/[?]/g, '\\?')));
		assert.match(message.sms, new RegExp(BLANK_OPENER.replace(/[?]/g, '\\?')));
		assert.doesNotMatch(message.text, /keep it to text/i);
		assert.doesNotMatch(message.sms, /keep it to text/i);
	});
});

describe('opener prompt', () => {
	it('forbids contact-method promises and still allows sending requested info by email', () => {
		assert.match(OPENER_SYSTEM, /Do not say how they will be contacted/);
		assert.match(OPENER_SYSTEM, /including by email/);
		assert.match(OPENER_SYSTEM, /don't call me/);
		assert.match(OPENER_SYSTEM, new RegExp(BLANK_OPENER.replace(/[?]/g, '\\?')));
	});
});
