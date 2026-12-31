/**
 * Readers for the inventory pages of the website platforms the dealers use. Each takes one page of HTML and returns
 * the vehicles on it plus the page count the site reports; crawl.ts walks the pages.
 */
import { BODY_TYPES, type BodyType, type Condition, type Vehicle } from './types';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', reg: '', trade: '', copy: '', bull: '•', ndash: '-', mdash: '-' };

export function decodeEntities(text: string): string {
	return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
		if (code[0] === '#') {
			const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
			if (n === 174 || n === 8482 || n === 169) return '';
			return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
		}
		return ENTITIES[code.toLowerCase()] ?? whole;
	});
}

/** Visible text of an HTML fragment, one line per block element. */
export function htmlToText(html: string): string {
	return decodeEntities(
		html
			.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
			.replace(/<!--[\s\S]*?-->/g, ' ')
			.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/dt|\/dd|\/section|\/article)\b[^>]*>/gi, '\n')
			.replace(/<[^>]+>/g, ' ')
	)
		.replace(/[®™©]/g, '')
		.split('\n')
		.map(line => line.replace(/\s+/g, ' ').trim())
		.filter(Boolean)
		.join('\n');
}

const tidy = (text: string): string => text.replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();

const number = (text: string | undefined): number | null => {
	if (!text) return null;
	const n = Number(text.replace(/[^\d.]/g, ''));
	return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

/** Makes that are written as two words, so the model isn't read as "Romeo Giulia". */
const TWO_WORD_MAKES = ['Alfa Romeo', 'Aston Martin', 'Land Rover', 'Rolls Royce', 'Mercedes Benz', 'Range Rover'];

/** Year, make, model and trim from a listing title such as "2022 Alfa Romeo Giulia Sprint". */
export function splitTitle(title: string): { year: number; make: string; model: string; rest: string } {
	const words = tidy(title).split(' ');
	const year = /^(19|20)\d{2}$/.test(words[0] ?? '') ? Number(words.shift()) : 0;
	const two = `${words[0] ?? ''} ${words[1] ?? ''}`;
	const make = TWO_WORD_MAKES.some(m => m.toLowerCase() === two.toLowerCase()) ? (words.splice(0, 2), two) : (words.shift() ?? '');
	const model = words.shift() ?? '';
	return { year, make, model, rest: words.join(' ') };
}

const TRUCK_MODELS = /\b(f-?150|f-?250|f-?350|f-?450|f-?550|super duty|silverado|sierra|ram (1500|2500|3500|4500|5500)|1500|2500|3500|4500|5500|tacoma|tundra|colorado|canyon|frontier|titan|ranger|ridgeline|gladiator|maverick|santa cruz|cybertruck|lightning|escalade ext|avalanche|sport trac)(sd|hd)?\b/i;
/** SUV and crossover model names, for feeds that list no body style. */
const SUV_MODELS = /\b(wrangler|grand cherokee|cherokee|compass|renegade|wagoneer|grand wagoneer|durango|journey|bronco|escape|edge|explorer|expedition|flex|ecosport|mach-e|tahoe|suburban|yukon|escalade|traverse|equinox|blazer|trailblazer|trax|tracker|acadia|terrain|envoy|enclave|encore|envision|xt4|xt5|xt6|lyriq|corsair|nautilus|aviator|navigator|mkc|mkx|4runner|rav4|highlander|sequoia|land cruiser|venza|bz4x|c-hr|pilot|passport|cr-v|hr-v|pathfinder|rogue|murano|armada|kicks|ariya|juke|xterra|outback|forester|crosstrek|ascent|tucson|santa fe|palisade|kona|venue|ioniq 5|sorento|telluride|sportage|seltos|soul|niro|ev9|cx-3|cx-30|cx-5|cx-50|cx-70|cx-9|cx-90|outlander|eclipse cross|atlas|tiguan|taos|id\.4|touareg|x1|x2|x3|x4|x5|x6|x7|ix|q3|q5|q7|q8|e-tron|rx|nx|gx|lx|ux|tx|rdx|mdx|qx50|qx55|qx60|qx80|xc40|xc60|xc90|range rover|defender|discovery|evoque|velar|macan|cayenne|gla|glb|glc|gle|gls|g-class|model x|model y|stelvio|levante|grecale)\b/i;
const SEDAN_MODELS = /\b(camry|corolla|avalon|accord|civic|insight|altima|sentra|maxima|versa|leaf|malibu|impala|cruze|sonic|spark|bolt|fusion|taurus|fiesta|focus|charger|300|sonata|elantra|accent|optima|k5|forte|rio|stinger|jetta|passat|arteon|golf|beetle|mazda3|mazda6|legacy|impreza|wrx|gs|es|is|ls|tlx|ilx|cts|ats|ct4|ct5|xts|regal|lacrosse|a3|a4|a6|a8|3 series|5 series|c-class|e-class|s-class|model 3|model s|g70|g80|g90|q50|q60|mkz|continental)\b/i;
const COUPE_MODELS = /\b(mustang|camaro|challenger|corvette|brz|gr86|86|miata|mx-5)\b/i;
const VAN_MODELS = /\b(transit|e-series|sienna|odyssey|pacifica|grand caravan|caravan|carnival|sedona|express|savana|promaster|sprinter|metris|quest|town (&|and) country|voyager|nv200|nv cargo)\b/i;

/** A body type from free text (a URL slug, a body label, or the model name as a last resort). */
export function bodyFrom(text: string): BodyType | '' {
	const t = text.toLowerCase();
	if (/\b(pickup|truck|crew cab|crewcab|supercrew|supercab|regular cab|quad cab|double cab|extended cab|chassis)\b/.test(t)) return 'Truck';
	if (/\b(minivan|van|cargo|passenger)\b/.test(t)) return 'Van';
	if (/\b(suv|sport utility|crossover|wagon 4 ?dr|4wd wagon|awd wagon)\b/.test(t)) return 'SUV';
	if (/\bconvertible|cabriolet|roadster|spyder|spider\b/.test(t)) return 'Convertible';
	if (/\bcoupe\b/.test(t)) return 'Coupe';
	if (/\bhatchback|liftback\b/.test(t)) return 'Hatchback';
	if (/\bwagon\b/.test(t)) return 'Wagon';
	if (/\bsedan\b/.test(t)) return 'Sedan';
	if (TRUCK_MODELS.test(t)) return 'Truck';
	if (VAN_MODELS.test(t)) return 'Van';
	if (SUV_MODELS.test(t)) return 'SUV';
	if (COUPE_MODELS.test(t)) return 'Coupe';
	if (SEDAN_MODELS.test(t)) return 'Sedan';
	const exact = BODY_TYPES.find(b => b.toLowerCase() === t.trim());
	return exact ?? '';
}

const conditionFrom = (text: string): Condition => (/certified|cpo/i.test(text) ? 'certified' : /\bnew\b/i.test(text) ? 'new' : 'used');

/** The asking price from a listing's text: the sale price first, else the first price that isn't a fee, total or payment. */
export function priceFrom(text: string): number | null {
	if (/call for price|call for pricing|price on request/i.test(text) && !/\$\s?\d/.test(text)) return null;
	const found = [...text.matchAll(/\$\s?([\d,]{3,})/g)].map(m => ({
		label: (text.slice(Math.max(0, (m.index ?? 0) - 45), m.index).split(/\$\s?[\d,.]+/).pop() ?? '').toLowerCase(),
		amount: number(m[1])
	}));
	const usable = found.filter(f => f.amount !== null && f.amount >= 500 && !/(doc|fee|total|down|\/mo|month|payment|save|savings|tax|was|msrp|rebate|discount|bonus|cash|off)/.test(f.label));
	const sale = usable.find(f => /sale|special|internet|our price|e-price|now/.test(f.label));
	return (sale ?? usable[0])?.amount ?? null;
}

const milesFrom = (text: string): number | null => {
	const m = text.match(/([\d,]+)\s*(?:mi\b|miles)/i) ?? text.match(/(?:mileage|odometer|miles)\s*:?\s*([\d,]+)/i);
	if (!m?.[1]) return null;
	const n = Number(m[1].replace(/,/g, ''));
	return Number.isFinite(n) ? n : null;
};

const labelled = (text: string, label: RegExp): string => {
	const m = text.match(label);
	return m?.[1] ? tidy(m[1]) : '';
};

const DRIVE = /\b(AWD|4WD|FWD|RWD|4x4|4X4|2WD|4MATIC|xDrive|quattro)\b/;

export interface PageRead {
	vehicles: Vehicle[];
	pages: number;
	total: number | null;
}

/** Splits a page into one HTML slice per listing link. `edge` picks whether a slice starts at a listing's first link or ends at its last. */
function slices(html: string, link: RegExp, edge: 'first' | 'last'): { key: string; href: string; html: string }[] {
	const hits: { key: string; href: string; at: number }[] = [];
	for (const m of html.matchAll(link)) if (m[1] && m[2] !== undefined && m.index !== undefined) hits.push({ key: m[2].toLowerCase(), href: m[1], at: m.index });
	const order: { key: string; href: string; first: number; last: number }[] = [];
	for (const h of hits) {
		const seen = order.find(o => o.key === h.key);
		if (seen) seen.last = h.at;
		else order.push({ key: h.key, href: h.href, first: h.at, last: h.at });
	}
	return order.map((o, i) => {
		if (edge === 'first') {
			const end = order[i + 1]?.first ?? Math.min(html.length, o.first + 20_000);
			return { key: o.key, href: o.href, html: html.slice(o.first, end) };
		}
		const start = i === 0 ? Math.max(0, o.first - 4_000) : (order[i - 1]?.last ?? 0);
		return { key: o.key, href: o.href, html: html.slice(start, o.last + 600) };
	});
}

const absolute = (origin: string, href: string): string => {
	try {
		return new URL(decodeEntities(href), origin).toString();
	} catch {
		return origin;
	}
};

/** DealerCarSearch (200autos.com, wildcatusedcars.com): server-rendered cards linking to /vdp/<id>/<slug>. */
export function readDealerCarSearch(html: string, origin: string): PageRead {
	const pageLine = html.match(/Page:?\s*(\d+)\s*of\s*(\d+)\s*\((\d+)\s*vehicles?\)/i);
	const vehicles: Vehicle[] = [];
	for (const s of slices(html, /href=["']((?:https?:\/\/[^"']+)?\/vdp\/(\d+)\/[^"']*)["']/gi, 'first')) {
		const titleLink = [...s.html.matchAll(new RegExp(`<a[^>]*/vdp/${s.key}/[^>]*>([\\s\\S]*?)</a>`, 'gi'))]
			.map(m => tidy(htmlToText(m[1] ?? '').replace(/\n/g, ' ')))
			.find(t => /^(19|20)\d{2}\s/.test(t));
		const slug = decodeURIComponent(s.href.split('/vdp/')[1]?.split('/')[1] ?? '').replace(/-for-sale-in-.*$/i, '');
		const fromSlug = slug.replace(/^(New|Used|Certified|Pre-Owned)-/i, '').replace(/-/g, ' ');
		const trimInCard = labelled(s.html, /class=["'][^"']*vehicle-?[tT]rim[^"']*["'][^>]*>([^<]*)</);
		let title = titleLink ?? fromSlug;
		if (trimInCard && !title.toLowerCase().endsWith(trimInCard.toLowerCase())) title = `${title} ${trimInCard}`;
		const text = htmlToText(s.html);
		const flat = text.replace(/\n/g, ' ');
		const parts = splitTitle(title);
		const vin = (labelled(flat, /VIN\s*#?:?\s*([A-HJ-NPR-Z0-9]{17})\b/) || '').toUpperCase();
		vehicles.push({
			id: vin || `dcs-${s.key}`,
			vin,
			stock: labelled(flat, /Stock\s*(?:#|No\.?|Number)?\s*:?\s*([A-Za-z0-9-]{2,20})\b/i),
			year: parts.year,
			make: parts.make,
			model: parts.model,
			trim: parts.rest,
			title: tidy(title),
			condition: conditionFrom(slug.split('-')[0] ?? ''),
			body: '',
			price: priceFrom(flat),
			miles: milesFrom(flat),
			color: labelled(flat, /\bColor\s*:\s*([A-Za-z][A-Za-z /-]{0,30}?)\s+(?:Interior|VIN|Engine|Stock|Trans|Drive|Mileage|Retail|Sale|Price|\$)/i),
			drivetrain: flat.match(DRIVE)?.[1] ?? '',
			url: absolute(origin, s.href.replace(/[?#].*$/, ''))
		});
	}
	return { vehicles, pages: pageLine ? Number(pageLine[2]) : 1, total: pageLine ? Number(pageLine[3]) : null };
}

/** DealerCarSearch listing ids on a filtered page (used to tag body types). */
export function dealerCarSearchIds(html: string): { ids: string[]; pages: number } {
	const ids = [...new Set([...html.matchAll(/\/vdp\/(\d+)\//g)].map(m => m[1] ?? ''))].filter(Boolean);
	const pageLine = html.match(/Page:?\s*\d+\s*of\s*(\d+)\s*\(\d+\s*vehicles?\)/i);
	return { ids, pages: pageLine ? Number(pageLine[1]) : 1 };
}

/** Every vehicle page link in a DealerInspire inventory sitemap (/dealer-inspire-inventory/inventory_sitemap). */
export function dealerInspireVehicleUrls(xml: string): string[] {
	const urls = [...xml.matchAll(/<loc>\s*([^<\s]+\/inventory\/[^<\s]+)\s*<\/loc>/gi)].map(m => decodeEntities(m[1] ?? ''));
	return [...new Set(urls.filter(Boolean))];
}

/** The JSON object assigned to `var <name> =` in a page's inline script, or null when the page has none. */
function assignedObject(html: string, name: string): unknown {
	const at = html.indexOf(`var ${name}`);
	if (at < 0) return null;
	const start = html.indexOf('{', at);
	if (start < 0) return null;
	let depth = 0;
	let inString = false;
	for (let i = start; i < html.length; i++) {
		const c = html[i];
		if (inString) {
			if (c === '\\') i++;
			else if (c === '"') inString = false;
		} else if (c === '"') inString = true;
		else if (c === '{') depth++;
		else if (c === '}' && --depth === 0) return JSON.parse(html.slice(start, i + 1));
	}
	return null;
}

/**
 * One DealerInspire vehicle page. The page's `inventory_localization.vehicle` record carries the VIN, stock, year,
 * make, model, trim, body, color, type (New, Used, Certified Used) and asking price ("our_price"); the mileage is
 * read from the page's "Mileage:" detail. Null when the page has no vehicle record (a sold car's page, or a site change).
 */
export function readDealerInspireVehicle(html: string, url: string): Vehicle | null {
	const data = assignedObject(html, 'inventory_localization');
	const record = isRecord(data) && isRecord(data.vehicle) ? data.vehicle : null;
	const vin = record ? str(record.vin).toUpperCase() : '';
	if (!record || !vin) return null;
	const year = num(record.year) ?? 0;
	const make = str(record.make);
	const model = str(record.model);
	const trim = str(record.trim);
	const type = str(record.type);
	const price = num(record.our_price);
	const mileage = html.match(/>\s*Mileage:\s*<\/[^>]+>[\s\S]{0,300}?>\s*([\d,]+)\s*</i)?.[1];
	const body = str(record.body);
	return {
		id: vin,
		vin,
		stock: str(record.stock),
		year,
		make,
		model,
		trim,
		title: [year || '', make, model, trim].filter(Boolean).join(' '),
		condition: conditionFrom(type),
		body: bodyFrom(body) || bodyFrom(str(record.bodytype)) || bodyFrom(`${model} ${trim}`),
		price: price !== null && price >= 500 ? price : null,
		miles: mileage ? Number(mileage.replace(/,/g, '')) : null,
		color: str(record.ext_color_generic) || str(record.ext_color),
		drivetrain: (`${trim} ${body} ${url}`.match(new RegExp(DRIVE.source, 'i'))?.[1] ?? '').toUpperCase(),
		url
	};
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? tidy(value) : typeof value === 'number' ? String(value) : '');
const num = (value: unknown): number | null => {
	const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
	return Number.isFinite(n) && n > 0 ? n : null;
};

/** Overfuel (bigjoeauto.com, 972cars.com): a Next.js site whose page data carries the full vehicle records. */
export function readOverfuel(html: string, origin: string): PageRead {
	const script = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
	if (!script) throw new Error('no __NEXT_DATA__ on the page (the site may have changed)');
	const data: unknown = JSON.parse(script);
	const props = isRecord(data) && isRecord(data.props) && isRecord(data.props.pageProps) ? data.props.pageProps : null;
	const inventory = props && isRecord(props.inventory) ? props.inventory : null;
	if (!inventory || !Array.isArray(inventory.results)) throw new Error('no inventory in the page data (the site may have changed)');
	const meta = isRecord(inventory.meta) ? inventory.meta : {};
	const total = num(meta.total);
	const limit = num(meta.limit) ?? 25;
	const vehicles: Vehicle[] = inventory.results.filter(isRecord).map(r => {
		const vin = str(r.vin).toUpperCase();
		const condition: Condition = Number(r.certified) === 1 ? 'certified' : /new/i.test(str(r.condition)) ? 'new' : 'used';
		const price = num(r.price);
		return {
			id: vin || `of-${str(r.id)}`,
			vin,
			stock: str(r.stocknumber),
			year: num(r.year) ?? 0,
			make: str(r.make),
			model: str(r.model),
			trim: str(r.trim),
			title: str(r.title) || [str(r.year), str(r.make), str(r.model), str(r.trim)].filter(Boolean).join(' '),
			condition,
			body: bodyFrom(str(r.body)) || bodyFrom(str(r.model)),
			price: price !== null && price >= 500 ? price : null,
			miles: typeof r.mileage === 'number' || typeof r.mileage === 'string' ? Number(r.mileage) || 0 : null,
			color: str(r.exteriorcolorstandard) || str(r.exteriorcolor),
			drivetrain: str(r.drivetrainstandard),
			url: absolute(origin, str(r.url))
		};
	});
	return { vehicles, pages: total ? Math.max(1, Math.ceil(total / limit)) : 1, total };
}
