/**
 * Builds the ADF 1.0 lead sent to a dealer's own CRM (https://adfxml.info/adf_spec.pdf): the `<?ADF VERSION "1.0"?>`
 * declaration, a prospect with requestdate, vehicle (year, make, model), customer (name plus phone or email), vendor
 * (vendorname) and provider. The `id` carries the HighLevel contact id with an increasing `sequence`, so a later send
 * for the same customer reads as an update of the same lead.
 */
import type { AdfVehicle } from './types';

export const ADF_ID_SOURCE = 'RockstarAI';
const PROVIDER_NAME = 'Rockstar AI';
const PROVIDER_URL = 'https://rockstarinfo.com';
/** The spec requires a vehicle on every prospect; a lead with none says so instead of leaving the block out. */
const NO_VEHICLE: AdfVehicle = {
	interest: 'buy', status: 'used', year: '', make: '', model: '', trim: '', vin: '', stock: '', odometer: '', odometer_units: '', price: '', color: '',
	comments: 'Vehicle not specified'
};

export interface CrmLead {
	contact_id: string;
	sequence: number;
	/** When this update was sent. */
	request_date: Date;
	first_name: string;
	last_name: string;
	email: string;
	phone: string;
	street: string;
	city: string;
	state: string;
	zip: string;
	vehicle: AdfVehicle | null;
	trade: AdfVehicle | null;
	/** The original lead source, e.g. "CarGurus". */
	lead_source: string;
	dealer_name: string;
	vendor_code: string;
	comments: string;
}

const escape = (value: string): string =>
	value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function tag(name: string, value: string, indent: string, attrs: Record<string, string> = {}): string {
	if (!value) return '';
	const a = Object.entries(attrs)
		.filter(([, v]) => v)
		.map(([k, v]) => ` ${k}="${escape(v)}"`)
		.join('');
	return `${indent}<${name}${a}>${escape(value)}</${name}>`;
}

const block = (name: string, lines: string[], indent: string, attrs = ''): string => {
	const inner = lines.filter(Boolean);
	return inner.length ? `${indent}<${name}${attrs}>\n${inner.join('\n')}\n${indent}</${name}>` : '';
};

/** ISO 8601 with the offset, as the spec asks: 2026-12-05T09:50:00-06:00. */
export function adfDate(at: Date, timeZone: string): string {
	const parts = Object.fromEntries(
		new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
			.formatToParts(at)
			.map(p => [p.type, p.value])
	);
	const local = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
	const offset = Math.round((local - Math.floor(at.getTime() / 1000) * 1000) / 60000);
	const sign = offset < 0 ? '-' : '+';
	const hh = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
	const mm = String(Math.abs(offset) % 60).padStart(2, '0');
	return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${sign}${hh}:${mm}`;
}

function vehicle(v: AdfVehicle, interest: string, indent: string): string {
	const i = `${indent}  `;
	return block(
		'vehicle',
		[
			tag('year', v.year, i),
			tag('make', v.make, i),
			tag('model', v.model, i),
			tag('vin', v.vin, i),
			tag('stock', v.stock, i),
			tag('trim', v.trim, i),
			tag('odometer', v.odometer, i, { units: /^k/i.test(v.odometer_units) ? 'km' : 'mi' }),
			tag('price', v.price, i, { type: 'asking' }),
			v.color ? `${i}<colorcombination>\n${tag('exteriorcolor', v.color, `${i}  `)}\n${i}</colorcombination>` : '',
			tag('comments', v.comments, i)
		],
		indent,
		` interest="${interest}" status="${v.status === 'new' ? 'new' : 'used'}"`
	);
}

export function buildAdf(lead: CrmLead, timeZone: string): string {
	const p = '  ';
	const i = '    ';
	const c = '      ';
	const fullName = `${lead.first_name} ${lead.last_name}`.trim();
	const customer = block(
		'customer',
		[
			block(
				'contact',
				[
					tag('name', lead.first_name, `${c}  `, { part: 'first' }),
					tag('name', lead.last_name, `${c}  `, { part: 'last' }),
					!lead.first_name && !lead.last_name ? tag('name', fullName || 'Unknown', `${c}  `, { part: 'full' }) : '',
					tag('email', lead.email, `${c}  `),
					tag('phone', lead.phone, `${c}  `, { type: 'voice' }),
					block(
						'address',
						[tag('street', lead.street, `${c}    `, { line: '1' }), tag('city', lead.city, `${c}    `), tag('regioncode', lead.state, `${c}    `), tag('postalcode', lead.zip, `${c}    `)],
						`${c}  `
					)
				],
				c
			),
			tag('comments', lead.comments, c)
		],
		i
	);
	const lines = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<?ADF VERSION "1.0"?>',
		'<adf>',
		`${p}<prospect status="${lead.sequence > 1 ? 'resend' : 'new'}">`,
		tag('id', lead.contact_id, i, { sequence: String(lead.sequence), source: ADF_ID_SOURCE }),
		tag('requestdate', adfDate(lead.request_date, timeZone), i),
		vehicle(lead.vehicle ?? NO_VEHICLE, 'buy', i),
		lead.trade ? vehicle(lead.trade, 'trade-in', i) : '',
		customer,
		block('vendor', [tag('id', lead.vendor_code, c, { source: ADF_ID_SOURCE }), tag('vendorname', lead.dealer_name, c)], i),
		block('provider', [tag('name', lead.lead_source ? `${PROVIDER_NAME} (${lead.lead_source})` : PROVIDER_NAME, c, { part: 'full' }), tag('service', 'AI lead response', c), tag('url', PROVIDER_URL, c)], i),
		`${p}</prospect>`,
		'</adf>'
	];
	return lines.filter(Boolean).join('\n');
}
