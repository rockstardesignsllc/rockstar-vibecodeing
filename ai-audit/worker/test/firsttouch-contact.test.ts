import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CONTACT_VEHICLE_FIELDS, firstTouchLead, leadFromContact, type ContactLeadSource } from '../src/adf/contactlead.ts';
import { firstTouch, vehicleName } from '../src/adf/firsttouch.ts';
import { BLANK_OPENER } from '../src/adf/opener.ts';
import type { AdfLead, AdfVehicle } from '../src/adf/types.ts';
import { contactCustomFields } from '../src/coach/ghl.ts';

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

const adfLead = (overrides: Partial<AdfLead> = {}): AdfLead => ({
	request_date: '',
	lead_id: 'adf-1',
	provider: 'CARFAX',
	first_name: 'Pat',
	last_name: 'Lee',
	email: 'pat@example.com',
	phone: '5015550100',
	phones: ['5015550100'],
	street: '',
	city: '',
	state: '',
	zip: '',
	comments: '',
	timeframe: '',
	vehicle: { ...emptyVehicle(), year: '2022', make: 'Ford', model: 'F-150' },
	trade: null,
	extras: [],
	...overrides
});

const contact = (fields: ContactLeadSource['custom_fields'] = []): ContactLeadSource => ({
	first: 'Pat',
	last: 'Lee',
	email: 'pat@example.com',
	phone: '5015550100',
	source: 'Manual',
	custom_fields: fields
});

const vehicleFields = (): ContactLeadSource['custom_fields'] => [
	{ id: CONTACT_VEHICLE_FIELDS.year.id, key: '', value: '2026' },
	{ id: CONTACT_VEHICLE_FIELDS.make.id, key: '', value: 'Ford' },
	{ id: CONTACT_VEHICLE_FIELDS.model.id, key: '', value: 'Explorer' },
	{ id: CONTACT_VEHICLE_FIELDS.trim.id, key: '', value: 'ST' },
	{ id: CONTACT_VEHICLE_FIELDS.stock.id, key: '', value: 'A1234' },
	{ id: CONTACT_VEHICLE_FIELDS.vin.id, key: '', value: '1FMUK8JH8TGC06074' },
	{ id: CONTACT_VEHICLE_FIELDS.price.id, key: '', value: '43995' },
	{ id: CONTACT_VEHICLE_FIELDS.source.id, key: '', value: 'Dealer Inspire' },
	{ id: CONTACT_VEHICLE_FIELDS.comments.id, key: '', value: 'Is this still available?' }
];

const touch = (lead: AdfLead | null, opener: string) =>
	firstTouch({
		dealer_name: 'Jay Hodge Ford',
		first_name: 'Pat',
		rep_name: 'Alex',
		lead,
		slots: [],
		booking_url: 'https://example.com/book',
		opener_line: opener,
		now: Date.parse('2026-12-28T18:00:00Z'),
		time_zone: 'America/Chicago'
	});

describe('HighLevel contact custom fields', () => {
	it('reads id/value pairs, including numerical year and price', () => {
		const fields = contactCustomFields([
			{ id: CONTACT_VEHICLE_FIELDS.year.id, value: 2026 },
			{ id: CONTACT_VEHICLE_FIELDS.make.id, value: 'Ford' },
			{ id: CONTACT_VEHICLE_FIELDS.price.id, value: 43995 },
			{ id: CONTACT_VEHICLE_FIELDS.stock.id, value: '  ' }
		]);
		assert.deepEqual(
			fields.map(field => [field.id, field.value]),
			[
				[CONTACT_VEHICLE_FIELDS.year.id, '2026'],
				[CONTACT_VEHICLE_FIELDS.make.id, 'Ford'],
				[CONTACT_VEHICLE_FIELDS.price.id, '43995'],
				[CONTACT_VEHICLE_FIELDS.stock.id, '']
			]
		);
	});

	it('matches a field by key when the payload includes one', () => {
		const lead = leadFromContact(
			contact([
				{ id: 'other-year', key: 'contact.vehicle_year', value: '2024' },
				{ id: 'other-make', key: 'vehicle_make', value: 'Ford' },
				{ id: 'other-model', key: 'contact.vehicle_model', value: 'Bronco' }
			])
		);
		assert.equal(vehicleName(lead), '2024 Ford Bronco');
	});
});

describe('first-touch lead source', () => {
	it('keeps the stored ADF lead even when the contact names a different vehicle', () => {
		const stored = adfLead();
		const lead = firstTouchLead(stored, contact(vehicleFields()));
		assert.equal(lead, stored);
		assert.equal(vehicleName(lead), '2022 Ford F-150');
		const message = touch(lead, '');
		assert.match(message.sms, /2022 Ford F-150/);
		assert.doesNotMatch(message.sms, /Explorer/);
		assert.equal(message.subject, 'Your 2022 Ford F-150 at Jay Hodge Ford');
	});

	it('builds a vehicle-specific opener from contact fields when no ADF lead is stored', () => {
		const lead = firstTouchLead(null, contact(vehicleFields()));
		assert.equal(vehicleName(lead), '2026 Ford Explorer');
		assert.equal(lead?.vehicle?.trim, 'ST');
		assert.equal(lead?.vehicle?.stock, 'A1234');
		assert.equal(lead?.vehicle?.vin, '1FMUK8JH8TGC06074');
		assert.equal(lead?.provider, 'Dealer Inspire');
		assert.equal(lead?.comments, 'Is this still available?');
		const message = touch(lead, '');
		assert.match(message.sms, /We got your request on the 2026 Ford Explorer/);
		assert.match(message.text, /We got your request on the 2026 Ford Explorer/);
		assert.equal(message.subject, 'Your 2026 Ford Explorer at Jay Hodge Ford');
		assert.doesNotMatch(message.sms, new RegExp(BLANK_OPENER.replace(/[?]/g, '\\?')));
	});

	it('falls back to the generic opener when neither an ADF lead nor contact vehicle fields exist', () => {
		const lead = firstTouchLead(null, contact());
		assert.equal(lead, null);
		assert.equal(vehicleName(lead), '');
		const message = touch(lead, BLANK_OPENER);
		assert.match(message.sms, new RegExp(BLANK_OPENER.replace(/[?]/g, '\\?')));
		assert.match(message.text, new RegExp(BLANK_OPENER.replace(/[?]/g, '\\?')));
		assert.equal(message.subject, 'Thanks for reaching out to Jay Hodge Ford');
		assert.equal(message.times, '');
	});
});
