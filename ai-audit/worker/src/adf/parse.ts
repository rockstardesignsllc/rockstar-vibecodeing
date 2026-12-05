/**
 * Reads ADF XML (https://adfxml.info/adf_spec.pdf) from any provider into one shape.
 *
 * Providers bend the spec: tag case varies, odometer arrives as mileage or miles, phones come typed or not, names come
 * as first/last parts or one full name, comments sit on the customer or the contact, and the trade-in is not always
 * the second vehicle. Every field therefore has a list of names it may arrive under, vehicles are told apart by their
 * `interest` attribute, and anything left over is kept in `extras` instead of being dropped.
 */
import { XMLParser } from 'fast-xml-parser';
import type { AdfLead, AdfVehicle } from './types';

type XmlNode = string | XmlElement | XmlNode[];
interface XmlElement {
	[key: string]: XmlNode | undefined;
}

const TEXT = '#text';
const ATTR = '@_';
const MAX_EXTRAS = 60;
const MAX_VALUE_CHARS = 2000;

const parser = new XMLParser({
	ignoreAttributes: false,
	attributeNamePrefix: ATTR,
	parseTagValue: false,
	parseAttributeValue: false,
	trimValues: true,
	ignoreDeclaration: true,
	ignorePiTags: true,
	processEntities: true,
	transformTagName: name => name.toLowerCase(),
	transformAttributeName: name => name.toLowerCase()
});

const VEHICLE_FIELDS: Record<Exclude<keyof AdfVehicle, 'interest' | 'status' | 'odometer_units'>, string[]> = {
	year: ['year', 'modelyear'],
	make: ['make', 'manufacturer'],
	model: ['model'],
	trim: ['trim', 'series', 'trimlevel'],
	vin: ['vin'],
	stock: ['stock', 'stocknumber', 'stock_number', 'stockno'],
	odometer: ['odometer', 'mileage', 'miles', 'hours', 'kilometers', 'km'],
	price: ['price', 'msrp', 'askingprice', 'listprice'],
	color: ['colorcombination', 'exteriorcolor', 'color'],
	comments: ['comments', 'comment', 'notes']
};
const KNOWN_TAGS = new Set([
	'adf', 'prospect', 'id', 'requestdate', 'vehicle', 'customer', 'contact', 'name', 'email', 'phone', 'address', 'street',
	'city', 'regioncode', 'state', 'postalcode', 'zip', 'country', 'comments', 'timeframe', 'description', 'earliestdate',
	'latestdate', 'vendor', 'vendorname', 'provider', 'service', 'url', 'interiorcolor', 'preference',
	...Object.values(VEHICLE_FIELDS).flat()
]);

const isElement = (node: XmlNode | undefined): node is XmlElement => typeof node === 'object' && node !== null && !Array.isArray(node);
const list = (node: XmlNode | undefined): XmlNode[] => (node === undefined ? [] : Array.isArray(node) ? node : [node]);
const clean = (value: string): string => value.replace(/\s+/g, ' ').trim().slice(0, MAX_VALUE_CHARS);

/** The text of a node: a string, or an element's #text. Several same-named nodes join with a space. */
function text(node: XmlNode | undefined): string {
	if (node === undefined) return '';
	if (typeof node === 'string') return clean(node);
	if (Array.isArray(node)) return clean(node.map(text).filter(Boolean).join(' '));
	const own = node[TEXT];
	return typeof own === 'string' ? clean(own) : '';
}

const attr = (node: XmlNode | undefined, name: string): string => (isElement(node) && typeof node[ATTR + name] === 'string' ? clean(String(node[ATTR + name])) : '');
const child = (node: XmlNode | undefined, ...names: string[]): XmlNode | undefined => {
	if (!isElement(node)) return undefined;
	for (const name of names) if (node[name] !== undefined) return node[name];
	return undefined;
};
const childText = (node: XmlNode | undefined, ...names: string[]): string => {
	for (const name of names) {
		const value = text(child(node, name));
		if (value) return value;
	}
	return '';
};

/** Where the ADF document starts: `<?xml`, `<?adf` or a bare `<adf>`, whichever comes first. */
export function adfStart(body: string): number {
	const lower = body.toLowerCase();
	const found = ['<?xml', '<?adf', '<adf'].map(h => lower.indexOf(h)).filter(i => i > -1);
	return found.length ? Math.min(...found) : -1;
}

/** Cuts the ADF document out of an email body: from its start to the closing </adf>. */
export function extractAdf(body: string): string | null {
	const start = adfStart(body);
	if (start < 0) return null;
	const end = body.toLowerCase().lastIndexOf('</adf>');
	if (end < start) return null;
	return body.slice(start, end + '</adf>'.length);
}

/** HTML-only emails carry the XML escaped (`&lt;adf&gt;`). This turns it back into XML. */
export const unescapeHtml = (html: string): string =>
	html
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&');

function readVehicle(node: XmlNode): AdfVehicle {
	const odometer = child(node, ...VEHICLE_FIELDS.odometer);
	const colors = child(node, 'colorcombination');
	return {
		interest: attr(node, 'interest').toLowerCase(),
		status: attr(node, 'status').toLowerCase(),
		year: childText(node, ...VEHICLE_FIELDS.year),
		make: childText(node, ...VEHICLE_FIELDS.make),
		model: childText(node, ...VEHICLE_FIELDS.model),
		trim: childText(node, ...VEHICLE_FIELDS.trim),
		vin: childText(node, ...VEHICLE_FIELDS.vin),
		stock: childText(node, ...VEHICLE_FIELDS.stock),
		odometer: text(odometer).replace(/[^\d.]/g, ''),
		odometer_units: attr(odometer, 'units') || (isElement(node) && node.hours !== undefined ? 'hours' : ''),
		price: text(child(node, ...VEHICLE_FIELDS.price)).replace(/[^\d.]/g, ''),
		color: childText(colors, 'exteriorcolor') || childText(node, 'exteriorcolor', 'color'),
		comments: childText(node, ...VEHICLE_FIELDS.comments)
	};
}

const isTrade = (v: AdfVehicle): boolean => v.interest === 'trade-in' || v.interest === 'sell' || v.interest === 'trade';

function splitName(contact: XmlNode | undefined): { first: string; last: string } {
	let first = '';
	let last = '';
	let full = '';
	for (const name of list(child(contact, 'name'))) {
		const part = attr(name, 'part').toLowerCase();
		const value = text(name);
		if (part === 'first') first ||= value;
		else if (part === 'last') last ||= value;
		else if (part === 'middle') continue;
		else full ||= value;
	}
	if (!first && !last && full) {
		const space = full.indexOf(' ');
		return space > -1 ? { first: full.slice(0, space), last: full.slice(space + 1) } : { first: full, last: '' };
	}
	return { first, last };
}

/** Phones in the order a salesperson would want them: cell, then anything untyped, then home/work, then fax last. */
function readPhones(contact: XmlNode | undefined): string[] {
	const rank = (type: string): number => (type.includes('cell') || type.includes('mobile') ? 0 : !type ? 1 : type.includes('fax') ? 3 : 2);
	return list(child(contact, 'phone'))
		.map(p => ({ value: text(p), type: `${attr(p, 'type')} ${attr(p, 'time')}`.toLowerCase().trim() }))
		.filter(p => p.value.replace(/\D/g, '').length >= 7)
		.sort((a, b) => rank(a.type) - rank(b.type))
		.map(p => p.value);
}

function collectExtras(node: XmlNode | undefined, path: string, out: string[]): void {
	if (out.length >= MAX_EXTRAS || node === undefined) return;
	if (Array.isArray(node)) {
		for (const item of node) collectExtras(item, path, out);
		return;
	}
	if (typeof node === 'string') return;
	for (const [key, value] of Object.entries(node)) {
		if (key.startsWith(ATTR) || key === TEXT || value === undefined) continue;
		const at = path ? `${path}.${key}` : key;
		if (!KNOWN_TAGS.has(key)) {
			const value_ = text(value);
			if (value_) out.push(`${at}: ${value_}`);
		}
		collectExtras(value, at, out);
	}
}

/** Parses one ADF document. Throws when the XML cannot be read or has no prospect. */
export function parseAdf(xml: string): AdfLead {
	const repaired = xml.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;');
	const doc: unknown = parser.parse(repaired);
	const prospect = isElement(doc as XmlNode) ? list(child(child(doc as XmlNode, 'adf'), 'prospect'))[0] : undefined;
	if (!isElement(prospect)) throw new Error('no <prospect> in the ADF');

	const customer = child(prospect, 'customer');
	const contact = child(customer, 'contact');
	const address = child(contact, 'address') ?? child(customer, 'address');
	const vehicles = list(child(prospect, 'vehicle')).map(readVehicle);
	/** With no interest attributes at all, the second vehicle is the trade, as providers that omit them send it. */
	const trade = vehicles.find(isTrade) ?? (vehicles.length > 1 && vehicles.every(v => !v.interest) ? (vehicles[1] ?? null) : null);
	const wanted = vehicles.find(v => v !== trade && !isTrade(v)) ?? null;
	const { first, last } = splitName(contact);
	const phones = readPhones(contact);
	const provider = child(prospect, 'provider');
	const timeframe = child(customer, 'timeframe');
	const extras: string[] = [];
	collectExtras(prospect, '', extras);

	return {
		request_date: childText(prospect, 'requestdate'),
		lead_id: text(list(child(prospect, 'id'))[0]),
		provider: childText(provider, 'name', 'service') || text(child(child(provider, 'contact'), 'name')),
		first_name: first,
		last_name: last,
		email: childText(contact, 'email'),
		phone: phones[0] ?? '',
		phones,
		street: text(child(address, 'street')),
		city: childText(address, 'city'),
		state: childText(address, 'regioncode', 'state'),
		zip: childText(address, 'postalcode', 'zip'),
		comments: childText(customer, 'comments') || childText(contact, 'comments') || childText(prospect, 'comments'),
		timeframe: childText(timeframe, 'description') || childText(timeframe, 'earliestdate'),
		vehicle: wanted,
		trade,
		extras
	};
}
