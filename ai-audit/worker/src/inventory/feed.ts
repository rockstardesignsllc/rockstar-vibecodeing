/**
 * Reads an inventory feed file that a dealer's inventory system (vAuto, Overfuel, or any other that exports CSV)
 * uploads to the Rockstar FTP inbox, which forwards it to POST /inventory/feed/<dealer>/<token>. Column names differ
 * between exporters, so each field is found by a list of known header names.
 */
import { bodyFrom } from './parse';
import type { Condition, CrawlResult, InventoryDealer, Vehicle } from './types';

/** Splits CSV (or tab/pipe separated) text into rows of cells. Handles quoted cells with commas, quotes and line breaks. */
export function parseDelimited(text: string): string[][] {
	const clean = text.replace(/^﻿/, '');
	const firstLine = clean.slice(0, clean.search(/\r?\n/) === -1 ? clean.length : clean.search(/\r?\n/));
	const counts: [string, number][] = [',', '\t', '|', ';'].map(d => [d, firstLine.split(d).length]);
	const delimiter = counts.reduce((best, c) => (c[1] > best[1] ? c : best))[0];
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = '';
	let quoted = false;
	for (let i = 0; i < clean.length; i++) {
		const ch = clean[i];
		if (quoted) {
			if (ch === '"' && clean[i + 1] === '"') {
				cell += '"';
				i++;
			} else if (ch === '"') quoted = false;
			else cell += ch;
		} else if (ch === '"' && cell === '') quoted = true;
		else if (ch === delimiter) {
			row.push(cell);
			cell = '';
		} else if (ch === '\n' || ch === '\r') {
			if (ch === '\r' && clean[i + 1] === '\n') i++;
			row.push(cell);
			if (row.some(c => c.trim() !== '')) rows.push(row);
			row = [];
			cell = '';
		} else cell += ch;
	}
	row.push(cell);
	if (row.some(c => c.trim() !== '')) rows.push(row);
	return rows;
}

const normalize = (header: string): string => header.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Header names each vehicle field is read from, most specific first. Compared without case, spaces or punctuation. */
const COLUMNS = {
	vin: ['vin', 'vehiclevin', 'vinnumber'],
	stock: ['stock', 'stocknumber', 'stockno', 'stocknum', 'stockid'],
	year: ['year', 'modelyear', 'vehicleyear'],
	make: ['make', 'vehiclemake'],
	model: ['model', 'vehiclemodel'],
	trim: ['trim', 'series', 'trimlevel', 'style', 'seriesdetail'],
	condition: ['newused', 'type', 'condition', 'inventorytype', 'vehicletype', 'usednew', 'neworused'],
	certified: ['certified', 'cpo', 'iscertified'],
	price: ['internetprice', 'saleprice', 'sellingprice', 'specialprice', 'price', 'askingprice', 'listprice', 'retailprice'],
	msrp: ['msrp'],
	miles: ['odometer', 'miles', 'mileage', 'odometerreading'],
	color: ['exteriorcolor', 'extcolor', 'colorexterior', 'color', 'exteriorcolorgeneric'],
	drivetrain: ['drivetrain', 'drivetype', 'drive', 'drivetraindesc'],
	body: ['bodystyle', 'body', 'bodytype', 'vehiclebody', 'segment'],
	url: ['vdpurl', 'vehiclepageurl', 'vdp', 'url', 'detailurl', 'vehicleurl', 'link', 'listingurl', 'websiteurl']
} as const satisfies Record<string, readonly string[]>;

type Field = keyof typeof COLUMNS;

const amount = (text: string): number | null => {
	const n = Number(text.replace(/[^\d.]/g, ''));
	return text.trim() && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

const conditionOf = (type: string, certified: string): Condition => {
	if (/^(y|yes|true|1)$/i.test(certified.trim()) || /certified|cpo/i.test(type)) return 'certified';
	return /^n$|\bnew\b/i.test(type.trim()) ? 'new' : 'used';
};

export interface FeedRead extends CrawlResult {
	/** The file's column headers, so a new exporter's layout can be checked. */
	columns: string[];
	/** Fields no column was found for. */
	missing: Field[];
	/** Rows skipped because they had neither a VIN nor a stock number. */
	skipped: number;
}

/** The vehicles in one feed file. Prices of 0 or blank are stored as "no price"; vehicles without a VDP link get the dealer's inventory page. */
export function readFeed(text: string, dealer: InventoryDealer): FeedRead {
	const rows = parseDelimited(text);
	const header = rows.shift() ?? [];
	const index = new Map(header.map((h, i) => [normalize(h), i]));
	const columnOf = {} as Record<Field, number | undefined>;
	for (const field of Object.keys(COLUMNS) as Field[]) columnOf[field] = COLUMNS[field].map(name => index.get(name)).find(i => i !== undefined);
	const missing = (Object.keys(COLUMNS) as Field[]).filter(f => columnOf[f] === undefined);
	const vehicles: Vehicle[] = [];
	let skipped = 0;
	for (const row of rows) {
		const get = (field: Field): string => {
			const i = columnOf[field];
			return i === undefined ? '' : (row[i] ?? '').trim();
		};
		const vin = get('vin').toUpperCase();
		const stock = get('stock');
		if (!vin && !stock) {
			skipped++;
			continue;
		}
		const year = Number(get('year')) || 0;
		const make = get('make');
		const model = get('model');
		const trim = get('trim');
		const title = [year || '', make, model, trim].filter(Boolean).join(' ');
		const url = get('url');
		const condition = conditionOf(get('condition'), get('certified'));
		const miles = get('miles').replace(/[^\d]/g, '');
		vehicles.push({
			id: vin || stock,
			vin,
			stock,
			year,
			make,
			model,
			trim,
			title,
			condition,
			body: bodyFrom(get('body')) || bodyFrom(`${model} ${trim}`),
			price: amount(get('price')) ?? (condition === 'new' ? amount(get('msrp')) : null),
			miles: miles ? Number(miles) : null,
			color: get('color'),
			drivetrain: get('drivetrain'),
			url: /^https?:\/\//i.test(url) ? url : dealer.inventory_url
		});
	}
	return { vehicles, site_total: vehicles.length, pages: 1, columns: header, missing, skipped };
}
