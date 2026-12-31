/**
 * Searching one dealer's stored inventory and writing the answer the way an AI agent can use it in a text: a few
 * lines per vehicle with price, miles and the link to the listing.
 */
import type { BodyType, Condition, StoredVehicle } from './types';

export type SortOrder = 'price_low' | 'price_high' | 'miles_low' | 'year_new' | 'newest_arrivals';

export interface SearchParams {
	query: string;
	condition: Condition | 'any';
	body_types: BodyType[];
	make: string;
	model: string;
	year_min: number | null;
	year_max: number | null;
	price_min: number | null;
	price_max: number | null;
	miles_max: number | null;
	sort: SortOrder;
	limit: number;
}

export const DEFAULT_LIMIT = 5;
export const MAX_LIMIT = 10;

const BODY_WORDS: Record<string, BodyType[]> = {
	truck: ['Truck'],
	trucks: ['Truck'],
	pickup: ['Truck'],
	pickups: ['Truck'],
	suv: ['SUV'],
	suvs: ['SUV'],
	crossover: ['SUV'],
	crossovers: ['SUV'],
	sedan: ['Sedan'],
	sedans: ['Sedan'],
	car: ['Sedan', 'Coupe', 'Convertible', 'Hatchback', 'Wagon'],
	cars: ['Sedan', 'Coupe', 'Convertible', 'Hatchback', 'Wagon'],
	coupe: ['Coupe'],
	coupes: ['Coupe'],
	convertible: ['Convertible'],
	convertibles: ['Convertible'],
	hatchback: ['Hatchback'],
	hatchbacks: ['Hatchback'],
	wagon: ['Wagon'],
	wagons: ['Wagon'],
	van: ['Van'],
	vans: ['Van'],
	minivan: ['Van'],
	minivans: ['Van']
};

const MAKE_ALIASES: Record<string, string> = {
	chevy: 'chevrolet',
	vw: 'volkswagen',
	mercedes: 'mercedes-benz',
	benz: 'mercedes-benz',
	caddy: 'cadillac',
	land: 'land rover',
	alfa: 'alfa romeo'
};

const STOP_WORDS = new Set(
	'a an the and or for with without in on of to i im i\'m we me my you your do does have has got any some looking look want need like find show see is are there one ones something vehicle vehicles inventory stock available under below less than over above around about between max min budget cheap cheaper cheapest affordable good nice price priced miles mileage low high new used preowned pre-owned certified please thanks thank'.split(
		' '
	)
);

const compact = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The body types a free-text word or list stands for ("trucks", "SUV, van"). */
export function bodyTypesFrom(text: string): BodyType[] {
	const found = new Set<BodyType>();
	for (const word of text.toLowerCase().split(/[^a-z]+/)) for (const b of BODY_WORDS[word] ?? []) found.add(b);
	return [...found];
}

const haystack = (v: StoredVehicle): { words: string; tight: string } => {
	const words = `${v.year} ${v.make} ${v.model} ${v.trim} ${v.title} ${v.body} ${v.color} ${v.drivetrain} ${v.condition} ${v.stock}`.toLowerCase();
	return { words, tight: compact(words) };
};

const tokenMatches = (token: string, hay: { words: string; tight: string }): boolean => {
	if (token === '4x4') return /\b(4wd|4x4|awd)\b/.test(hay.words);
	if (token === 'awd') return /\b(awd|4wd|4x4|4matic|xdrive|quattro)\b/.test(hay.words);
	const tight = compact(MAKE_ALIASES[token] ?? token);
	return tight.length > 0 && (hay.words.includes(token) || hay.tight.includes(tight));
};

/** Free-text words that are worth matching against the listings (no filler, no prices, no body words). */
export function queryTokens(query: string): string[] {
	return query
		.toLowerCase()
		.replace(/\$?\d+(\.\d+)?k\b/g, ' ')
		.replace(/\$[\d,]+/g, ' ')
		.split(/[\s,/]+/)
		.map(t => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
		.filter(t => t && !STOP_WORDS.has(t) && !BODY_WORDS[t] && !/^\d{5,}$/.test(t));
}

const makeMatches = (v: StoredVehicle, make: string): boolean => {
	const want = compact(MAKE_ALIASES[make.toLowerCase().trim()] ?? make);
	const have = compact(v.make);
	return want.length > 0 && (have === want || have.startsWith(want) || want.startsWith(have));
};

const modelMatches = (v: StoredVehicle, model: string): boolean => {
	const want = compact(model);
	return want.length > 0 && (compact(v.model).includes(want) || compact(`${v.model} ${v.trim}`).includes(want) || compact(v.title).includes(want));
};

const byPrice = (dir: 1 | -1) => (a: StoredVehicle, b: StoredVehicle): number => {
	if (a.price === null && b.price === null) return 0;
	if (a.price === null) return 1;
	if (b.price === null) return -1;
	return (a.price - b.price) * dir;
};

const SORTS: Record<SortOrder, (a: StoredVehicle, b: StoredVehicle) => number> = {
	price_low: byPrice(1),
	price_high: byPrice(-1),
	miles_low: (a, b) => (a.miles ?? Number.MAX_SAFE_INTEGER) - (b.miles ?? Number.MAX_SAFE_INTEGER),
	year_new: (a, b) => b.year - a.year,
	newest_arrivals: (a, b) => b.first_seen.localeCompare(a.first_seen)
};

export interface SearchResult {
	matches: StoredVehicle[];
	total: number;
	/** Vehicles that matched everything except a price filter, because the site shows no price for them yet. */
	unpriced: StoredVehicle[];
	/** True when no vehicle matched every word, so these are the closest ones. */
	closest: boolean;
}

export function searchVehicles(all: StoredVehicle[], p: SearchParams): SearchResult {
	const tokens = queryTokens(p.query);
	const bodies = new Set<BodyType>([...p.body_types, ...bodyTypesFrom(p.query)]);
	const base = all.filter(v => {
		if (p.condition === 'new' && v.condition !== 'new') return false;
		if (p.condition === 'used' && v.condition === 'new') return false;
		if (p.condition === 'certified' && v.condition !== 'certified') return false;
		if (bodies.size && !(v.body && bodies.has(v.body))) return false;
		if (p.make && !makeMatches(v, p.make)) return false;
		if (p.model && !modelMatches(v, p.model)) return false;
		if (p.year_min !== null && v.year < p.year_min) return false;
		if (p.year_max !== null && v.year > p.year_max) return false;
		if (p.miles_max !== null && (v.miles === null || v.miles > p.miles_max)) return false;
		return true;
	});
	const priced = (v: StoredVehicle): boolean => {
		if (p.price_min === null && p.price_max === null) return true;
		if (v.price === null) return false;
		return (p.price_min === null || v.price >= p.price_min) && (p.price_max === null || v.price <= p.price_max);
	};
	const scored = base.map(v => {
		const hay = haystack(v);
		return { v, hits: tokens.filter(t => tokenMatches(t, hay)).length };
	});
	let pool = scored.filter(s => s.hits === tokens.length);
	let closest = false;
	if (!pool.length && tokens.length > 1) {
		pool = scored.filter(s => s.hits > 0);
		closest = pool.length > 0;
	}
	const sort = SORTS[p.sort];
	const ordered = pool.sort((a, b) => b.hits - a.hits || sort(a.v, b.v)).map(s => s.v);
	const matches = ordered.filter(priced);
	const unpriced = p.price_min !== null || p.price_max !== null ? ordered.filter(v => v.price === null) : [];
	return { matches: matches.slice(0, p.limit), total: matches.length, unpriced, closest };
}

const money = (n: number): string => `$${n.toLocaleString('en-US')}`;

const centralTime = (iso: string | null): string => {
	if (!iso) return 'not yet';
	return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) + ' CT';
};

/** One vehicle as a line the agent can paste into a text. */
export function vehicleLine(v: StoredVehicle): string {
	const price = v.price === null ? 'no price listed yet' : money(v.price);
	const miles = v.miles === null ? '' : v.condition === 'new' && v.miles < 500 ? 'new' : `${v.miles.toLocaleString('en-US')} miles`;
	const bits = [v.condition === 'certified' ? 'Certified' : v.condition === 'new' ? 'New' : 'Used', price, miles, v.color, v.drivetrain, v.stock ? `stock ${v.stock}` : '']
		.filter(Boolean)
		.join(' | ');
	return `${v.title} | ${bits}\n${v.url}`;
}

export function resultText(r: SearchResult, p: SearchParams, dealerName: string, inventoryUrl: string, updatedAt: string | null): string {
	const head = `${dealerName} inventory, updated ${centralTime(updatedAt)}.`;
	const lines: string[] = [head];
	if (!r.total && !r.unpriced.length) {
		lines.push('No vehicles on the lot match that right now.');
		lines.push(`Browse everything: ${inventoryUrl}`);
		return lines.join('\n');
	}
	if (r.total) {
		lines.push(
			`${r.closest ? 'Nothing matches every word, closest' : 'Found'} ${r.total} ${r.total === 1 ? 'match' : 'matches'}${r.total > r.matches.length ? `, showing ${r.matches.length}` : ''} (sorted by ${p.sort.replace('_', ' ')}):`
		);
		r.matches.forEach((v, i) => lines.push(`${i + 1}. ${vehicleLine(v)}`));
	} else {
		lines.push('Nothing with a listed price fits that range.');
	}
	if (r.unpriced.length) {
		lines.push(`Also ${r.unpriced.length} matching ${r.unpriced.length === 1 ? 'vehicle has' : 'vehicles have'} no price listed yet:`);
		r.unpriced.slice(0, 3).forEach(v => lines.push(`- ${vehicleLine(v)}`));
	}
	lines.push(`Browse everything: ${inventoryUrl}`);
	return lines.join('\n');
}

/** Counts by body type and make plus the price range, for "what do you have?" questions. */
export function overviewText(all: StoredVehicle[], dealerName: string, inventoryUrl: string, updatedAt: string | null): string {
	if (!all.length) return `${dealerName} inventory has not been loaded yet. Browse everything: ${inventoryUrl}`;
	const count = <K extends string>(key: (v: StoredVehicle) => K): [K, number][] => {
		const m = new Map<K, number>();
		for (const v of all) m.set(key(v), (m.get(key(v)) ?? 0) + 1);
		return [...m.entries()].sort((a, b) => b[1] - a[1]);
	};
	const prices = all.map(v => v.price).filter((n): n is number => n !== null);
	const newCount = all.filter(v => v.condition === 'new').length;
	return [
		`${dealerName} inventory, updated ${centralTime(updatedAt)}: ${all.length} vehicles${newCount ? ` (${newCount} new, ${all.length - newCount} used)` : ''}.`,
		`By type: ${count(v => v.body || 'Other')
			.map(([k, n]) => `${k} ${n}`)
			.join(', ')}.`,
		`By make: ${count(v => v.make || 'Other')
			.slice(0, 15)
			.map(([k, n]) => `${k} ${n}`)
			.join(', ')}.`,
		prices.length ? `Prices run ${money(Math.min(...prices))} to ${money(Math.max(...prices))}${prices.length < all.length ? `; ${all.length - prices.length} ${all.length - prices.length === 1 ? 'has' : 'have'} no price listed yet` : ''}.` : 'No prices are listed yet.',
		`Browse everything: ${inventoryUrl}`
	].join('\n');
}

/** A vehicle by stock number, VIN or the last 6+ characters of the VIN. */
export function findVehicle(all: StoredVehicle[], key: string): StoredVehicle | null {
	const k = compact(key);
	if (!k) return null;
	return all.find(v => compact(v.stock) === k || compact(v.vin) === k) ?? (k.length >= 6 ? (all.find(v => v.vin && compact(v.vin).endsWith(k)) ?? null) : null);
}
