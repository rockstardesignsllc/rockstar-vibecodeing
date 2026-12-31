/**
 * First-touch vehicle data when the Worker has no stored ADF lead for the contact.
 *
 * Manually created HighLevel contacts (Dealer Connection and Dealer Inspire leads entered from eLead) never
 * land as ADF email, so `leadFor` finds nothing. Those contacts still carry the vehicle on the custom fields
 * the intake snapshot writes. GET /contacts returns each field as `{ id, value }`; keys are matched when a
 * payload includes them. A stored ADF lead always wins, so ADF first touch stays unchanged.
 */
import type { ContactCustomField, ContactRecord } from '../coach/ghl';
import type { AdfLead, AdfVehicle } from './types';

/** Jay Hodge Ford contact fields. Other dealer snapshots reuse the same keys; ids are location-specific. */
export const CONTACT_VEHICLE_FIELDS = {
	year: { key: 'vehicle_year', id: 'iN5HGtZC0EI5uizsNw12' },
	make: { key: 'vehicle_make', id: 'ZzRzPXnozOQDBXXgDQk5' },
	model: { key: 'vehicle_model', id: 'teLNtfVJ2GqbJbqbpBpH' },
	trim: { key: 'vehicle_trim_level', id: 'hyWruD1OjyDcC9gYx0ID' },
	stock: { key: 'vehicle_stock_number', id: 'MFV4j9FrSkAMwDp6u25t' },
	vin: { key: 'vehicle_vin', id: 'yEP1n3Rpkezpu2KAEtgv' },
	price: { key: 'vehicle_price', id: 'I4ER3DwXkiyzmYXs9aKt' },
	source: { key: 'vehicle_lead_vendor_source', id: 'U49vCcUqwor0CEt2uDwM' },
	comments: { key: 'vehicle_customer_comments', id: 'PQL5nx7g023B0jqNDVK3' }
} as const;

type FieldSpec = (typeof CONTACT_VEHICLE_FIELDS)[keyof typeof CONTACT_VEHICLE_FIELDS];

const bareKey = (key: string): string => key.replace(/^contact\./i, '').toLowerCase();

/** The contact custom field matching this key or id, empty when it is missing or blank. */
export function contactField(fields: ContactCustomField[], spec: FieldSpec): string {
	const match = fields.find(field => field.id === spec.id || (field.key !== '' && bareKey(field.key) === spec.key));
	return match?.value.trim() ?? '';
}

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

export type ContactLeadSource = Pick<ContactRecord, 'first' | 'last' | 'email' | 'phone' | 'source' | 'custom_fields'>;

/**
 * A lead built from the HighLevel contact, or null when the contact has none of the vehicle fields.
 * Make or model is enough for the vehicle-specific first touch; comments alone still feed the no-vehicle opener.
 */
export function leadFromContact(contact: ContactLeadSource): AdfLead | null {
	const fields = contact.custom_fields;
	const year = contactField(fields, CONTACT_VEHICLE_FIELDS.year);
	const make = contactField(fields, CONTACT_VEHICLE_FIELDS.make);
	const model = contactField(fields, CONTACT_VEHICLE_FIELDS.model);
	const trim = contactField(fields, CONTACT_VEHICLE_FIELDS.trim);
	const stock = contactField(fields, CONTACT_VEHICLE_FIELDS.stock);
	const vin = contactField(fields, CONTACT_VEHICLE_FIELDS.vin);
	const price = contactField(fields, CONTACT_VEHICLE_FIELDS.price);
	const source = contactField(fields, CONTACT_VEHICLE_FIELDS.source);
	const comments = contactField(fields, CONTACT_VEHICLE_FIELDS.comments);
	if (![year, make, model, trim, stock, vin, price, source, comments].some(Boolean)) return null;
	const vehicle: AdfVehicle | null =
		year || make || model || trim || stock || vin || price ? { ...emptyVehicle(), year, make, model, trim, stock, vin, price } : null;
	return {
		request_date: '',
		lead_id: '',
		provider: source || contact.source,
		first_name: contact.first,
		last_name: contact.last,
		email: contact.email,
		phone: contact.phone,
		phones: contact.phone ? [contact.phone] : [],
		street: '',
		city: '',
		state: '',
		zip: '',
		comments,
		timeframe: '',
		vehicle,
		trade: null,
		extras: []
	};
}

/** The stored ADF lead when the Worker received one; otherwise the contact's own vehicle fields. */
export function firstTouchLead(stored: AdfLead | null, contact: ContactLeadSource): AdfLead | null {
	return stored ?? leadFromContact(contact);
}
