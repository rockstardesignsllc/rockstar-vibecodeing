/**
 * Reads lead emails that carry no ADF: the plain "Label: value" emails some providers send instead (CARFAX Car
 * Listings among them). Labels are matched against a dictionary of the names each field arrives under, a combined
 * "Year/Make/Model" is split, comments may run over several lines, and every label it doesn't know is kept in
 * `extras`, so nothing the provider sent is lost.
 */
import { unescapeHtml } from './parse';
import type { AdfLead, AdfVehicle, InboundEmail } from './types';

const MAX_EXTRAS = 60;
const MAX_VALUE_CHARS = 2000;

type LeadField = 'first' | 'last' | 'full' | 'email' | 'phone' | 'street' | 'city' | 'state' | 'zip' | 'comments' | 'timeframe' | 'lead_id' | 'date' | 'provider';
type VehicleField = 'ymm' | 'year' | 'make' | 'model' | 'trim' | 'vin' | 'stock' | 'price' | 'odometer' | 'status' | 'color';

/** Label (lowercase, letters and digits only) to field. */
const LEAD_LABELS: Record<string, LeadField> = {
	firstname: 'first', first: 'first', fname: 'first', givenname: 'first',
	lastname: 'last', last: 'last', lname: 'last', surname: 'last', familyname: 'last',
	name: 'full', fullname: 'full', customername: 'full', customer: 'full', contactname: 'full', buyername: 'full', shoppername: 'full',
	email: 'email', emailaddress: 'email', customeremail: 'email',
	phone: 'phone', phonenumber: 'phone', cellphone: 'phone', cell: 'phone', mobile: 'phone', mobilephone: 'phone', homephone: 'phone',
	workphone: 'phone', dayphone: 'phone', daytimephone: 'phone', eveningphone: 'phone', telephone: 'phone', tel: 'phone', customerphone: 'phone',
	address: 'street', streetaddress: 'street', street: 'street', address1: 'street',
	city: 'city', state: 'state', province: 'state', region: 'state',
	zip: 'zip', zipcode: 'zip', postalcode: 'zip', postcode: 'zip',
	comments: 'comments', comment: 'comments', additionalcomments: 'comments', customercomments: 'comments', shoppercomment: 'comments',
	message: 'comments', questions: 'comments', question: 'comments', notes: 'comments',
	timeframe: 'timeframe', purchasetimeframe: 'timeframe', timetobuy: 'timeframe',
	leadid: 'lead_id', id: 'lead_id', referenceid: 'lead_id',
	datesubmitted: 'date', submitted: 'date', date: 'date', requestdate: 'date', leaddate: 'date',
	leadsource: 'provider', source: 'provider', provider: 'provider'
};
const VEHICLE_LABELS: Record<string, VehicleField> = {
	yearmakemodel: 'ymm', vehicle: 'ymm', vehicleofinterest: 'ymm', vehicleinterest: 'ymm', car: 'ymm',
	year: 'year', modelyear: 'year', make: 'make', model: 'model', trim: 'trim', series: 'trim',
	vin: 'vin', stock: 'stock', stocknumber: 'stock', stockno: 'stock',
	price: 'price', askingprice: 'price', listprice: 'price', saleprice: 'price', internetprice: 'price',
	mileage: 'odometer', miles: 'odometer', odometer: 'odometer',
	condition: 'status', newused: 'status', type: 'status',
	color: 'color', exteriorcolor: 'color'
};
/** A label that starts with one of these describes the customer's trade-in, e.g. "Trade-In Vehicle", "Trade Mileage". */
const TRADE_PREFIXES = ['tradein', 'trade'];

const clip = (value: string): string => value.replace(/\s+/g, ' ').trim().slice(0, MAX_VALUE_CHARS);
const key = (label: string): string => label.toLowerCase().replace(/[^a-z0-9]/g, '');
const LABEL_LINE = /^\s*([A-Za-z][A-Za-z0-9 /#()'&.-]{0,40}?)\s*:\s*(.*)$/;

const emptyVehicle = (): AdfVehicle => ({
	interest: '', status: '', year: '', make: '', model: '', trim: '', vin: '', stock: '', odometer: '', odometer_units: '', price: '', color: '', comments: ''
});

/** The email's plain text, or its HTML turned into lines of text when it has none. */
export function bodyText(email: InboundEmail): string {
	if (email.text.trim()) return email.text;
	return unescapeHtml(email.html.replace(/<\/(p|div|tr|li|h\d)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' '));
}

/** "Label: value" pairs in order. A label with nothing after it takes the next plain line; comments run to a blank line. */
function pairs(body: string): Array<[string, string]> {
	const lines = body.replace(/\r/g, '').split('\n');
	const out: Array<[string, string]> = [];
	for (let i = 0; i < lines.length; i++) {
		const match = LABEL_LINE.exec(lines[i] ?? '');
		if (!match || /^https?$/i.test(match[1] ?? '')) continue;
		const label = (match[1] ?? '').trim();
		let value = (match[2] ?? '').trim();
		const next = (lines[i + 1] ?? '').trim();
		if (!value && next && !LABEL_LINE.test(next)) {
			value = next;
			i++;
		}
		if (LEAD_LABELS[key(label)] === 'comments') {
			while (i + 1 < lines.length && (lines[i + 1] ?? '').trim() && !LABEL_LINE.test(lines[i + 1] ?? '')) value += ` ${(lines[++i] ?? '').trim()}`;
		}
		if (value) out.push([label, clip(value)]);
	}
	return out;
}

function setVehicle(v: AdfVehicle, field: VehicleField, value: string): void {
	if (field === 'ymm') {
		const parts = value.split(/\s+/);
		const year = /^(19|20)\d{2}$/.test(parts[0] ?? '') ? (parts.shift() ?? '') : '';
		v.year ||= year;
		v.make ||= parts.shift() ?? '';
		v.model ||= parts.join(' ');
		return;
	}
	if (field === 'price' || field === 'odometer') v[field] ||= value.replace(/[^\d.]/g, '');
	else if (field === 'status') v.status ||= /new/i.test(value) ? 'new' : /used|pre-?owned|certified/i.test(value) ? 'used' : '';
	else v[field] ||= value;
}

const hasVehicle = (v: AdfVehicle): boolean => Boolean(v.year || v.make || v.model || v.vin);

/**
 * A lead from a plain-text lead email, or null when the email doesn't read as one: it needs a way to reach the
 * customer (phone or email) and a name or a vehicle.
 */
export function parseTextLead(body: string, subject: string): AdfLead | null {
	const lead: AdfLead = {
		request_date: '', lead_id: '', provider: '', first_name: '', last_name: '', email: '', phone: '', phones: [],
		street: '', city: '', state: '', zip: '', comments: '', timeframe: '', vehicle: null, trade: null, extras: []
	};
	let full = '';
	const vehicle = emptyVehicle();
	const trade = emptyVehicle();
	for (const [label, value] of pairs(body)) {
		const k = key(label);
		const tradePrefix = TRADE_PREFIXES.find(p => k.startsWith(p) && k.length > p.length);
		const tradeField = tradePrefix ? VEHICLE_LABELS[k.slice(tradePrefix.length)] : undefined;
		const field = LEAD_LABELS[k];
		const vehicleField = VEHICLE_LABELS[k];
		if (tradeField) setVehicle(trade, tradeField, value);
		else if (k === 'tradein' || k === 'trade') setVehicle(trade, 'ymm', value);
		else if (field === 'first') lead.first_name ||= value;
		else if (field === 'last') lead.last_name ||= value;
		else if (field === 'full') full ||= value;
		else if (field === 'email') lead.email ||= (/[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,}/.exec(value)?.[0] ?? '');
		else if (field === 'phone') {
			if (value.replace(/\D/g, '').length >= 7 && !lead.phones.includes(value)) lead.phones.push(value);
		} else if (field === 'street') lead.street ||= value;
		else if (field === 'city') lead.city ||= value;
		else if (field === 'state') lead.state ||= value;
		else if (field === 'zip') lead.zip ||= value;
		else if (field === 'comments') lead.comments = lead.comments ? `${lead.comments}\n${value}` : value;
		else if (field === 'timeframe') lead.timeframe ||= value;
		else if (field === 'lead_id') lead.lead_id ||= value;
		else if (field === 'date') lead.request_date ||= value;
		else if (field === 'provider') lead.provider ||= value;
		else if (vehicleField) setVehicle(vehicle, vehicleField, value);
		else if (lead.extras.length < MAX_EXTRAS) lead.extras.push(`${label}: ${value}`);
	}
	if (!lead.first_name && !lead.last_name) {
		const name = full || (/^\s*(.{2,60}?) (?:is interested in|has submitted|would like|wants)\b/im.exec(body)?.[1] ?? '');
		const space = name.trim().indexOf(' ');
		lead.first_name = space > -1 ? name.trim().slice(0, space) : name.trim();
		lead.last_name = space > -1 ? name.trim().slice(space + 1) : '';
	}
	lead.phone = lead.phones[0] ?? '';
	/** A trade-in appraisal lead describes the customer's own car, which goes in the trade slot. */
	const tradeLead = /trade[- ]?in/i.test(subject) && !hasVehicle(trade);
	lead.vehicle = hasVehicle(vehicle) && !tradeLead ? { ...vehicle, interest: 'buy' } : null;
	lead.trade = hasVehicle(trade) ? { ...trade, interest: 'trade-in' } : tradeLead && hasVehicle(vehicle) ? { ...vehicle, interest: 'trade-in' } : null;
	const reachable = Boolean(lead.phone || lead.email);
	const identified = Boolean(lead.first_name || lead.last_name || lead.vehicle || lead.trade);
	return reachable && identified ? lead : null;
}

/** The lead in an email that has no ADF, if it reads as a plain-text lead. */
export const textLead = (email: InboundEmail): AdfLead | null => parseTextLead(bodyText(email), email.subject);
