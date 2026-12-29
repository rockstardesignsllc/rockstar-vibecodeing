import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { webhookPayload, WILDCAT_LOCATION_ID } from '../src/adf/payload.ts';
import type { AdfLead, AdfVehicle } from '../src/adf/types.ts';

const OTHER_LOCATION_ID = 'eQCzlstkp9v6T7fTS2oP';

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
	phone: '555-555-0123',
	phones: ['555-555-0123'],
	street: '',
	city: '',
	state: '',
	zip: '',
	comments: 'Looking for a used truck',
	timeframe: '',
	vehicle: null,
	trade: null,
	extras: [],
	...overrides
});

type SellVehicle = {
	make: string;
	model: string;
	year: string;
	odometer: string;
	trim: string;
	vin: string;
	comments: string;
};

type Payload = {
	adf: {
		contact: { comments: string; email: string; phone: string };
		interestVehicle: { make: string; model: string; year: string; trim: string; odometer: string };
		sellVehicle: SellVehicle;
	};
};

const payloadOf = (value: object): Payload => value as Payload;

const emptySellVehicle: SellVehicle = {
	make: '',
	model: '',
	year: '',
	odometer: '',
	trim: '',
	vin: '',
	comments: ''
};

const spaceSellVehicle: SellVehicle = {
	make: ' ',
	model: ' ',
	year: ' ',
	odometer: ' ',
	trim: ' ',
	vin: ' ',
	comments: ' '
};

describe('webhookPayload sellVehicle blanks', () => {
	it('keeps the single-space fallback for dealers other than Wildcat', () => {
		const payload = payloadOf(webhookPayload(lead(), 'CarGurus <leads@messages.cargurus.com>', '', OTHER_LOCATION_ID));
		assert.deepEqual(payload.adf.sellVehicle, spaceSellVehicle);
	});

	it('keeps the single-space fallback when no location id is given', () => {
		const payload = payloadOf(webhookPayload(lead(), 'CarGurus <leads@messages.cargurus.com>'));
		assert.deepEqual(payload.adf.sellVehicle, spaceSellVehicle);
	});

	it('sends trimmed empty sellVehicle fields for Wildcat when the lead has no trade', () => {
		const payload = payloadOf(webhookPayload(lead(), 'CarGurus <leads@messages.cargurus.com>', '', WILDCAT_LOCATION_ID));
		assert.deepEqual(payload.adf.sellVehicle, emptySellVehicle);
	});

	it('trims whitespace-only Wildcat trade fields to empty strings', () => {
		const trade = { ...emptyVehicle(), make: '  ', model: ' ', year: '\t', comments: '   ' };
		const payload = payloadOf(webhookPayload(lead({ trade }), 'CarGurus <leads@messages.cargurus.com>', '', WILDCAT_LOCATION_ID));
		assert.equal(payload.adf.sellVehicle.make, '');
		assert.equal(payload.adf.sellVehicle.model, '');
		assert.equal(payload.adf.sellVehicle.year, '');
		assert.equal(payload.adf.sellVehicle.comments, '');
	});

	it('keeps a real Wildcat trade and leaves other payload blanks unchanged', () => {
		const trade = { ...emptyVehicle(), year: '2016', make: 'Chevrolet', model: 'Silverado 1500', odometer: '112000' };
		const payload = payloadOf(webhookPayload(lead({ trade }), 'CarGurus <leads@messages.cargurus.com>', '', WILDCAT_LOCATION_ID));
		assert.equal(payload.adf.sellVehicle.make, 'Chevrolet');
		assert.equal(payload.adf.sellVehicle.model, 'Silverado 1500');
		assert.equal(payload.adf.sellVehicle.year, '2016');
		assert.equal(payload.adf.sellVehicle.odometer, '112000');
		assert.equal(payload.adf.sellVehicle.trim, '');
		assert.equal(payload.adf.interestVehicle.make, '');
		assert.equal(payload.adf.interestVehicle.odometer, ' ');
		assert.equal(payload.adf.contact.comments, 'Looking for a used truck');
	});
});
