/**
 * The Deal Desk (payment calculator) Mat orders for a new dealer on the review page. The answers follow
 * payment-calculator/NEW-CALCULATOR.md, so whoever builds the desk has everything without asking again.
 */
import type { ProductForms } from './products';

export type CalculatorType = 'standard' | 'subprime';
export type PaymentLayout = 'adjustable' | 'grid';

export interface GridDefaults {
	rate: string;
	rate_display: 'shown' | 'hidden';
	terms: string;
	down_payments: string;
}

export interface DealDeskRequest {
	calculator_type: CalculatorType;
	layout: PaymentLayout;
	grid?: GridDefaults;
	accent_color: string;
	subdomain: string;
	alert_emails: string[];
	notes: string;
	/** Public address of the uploaded logo, or empty when none was sent. */
	logo_url: string;
	saved_at: string;
}

/** What the review page sends; the logo arrives as a data URI and is stored apart from the signup. */
export type DealDeskInput = Omit<DealDeskRequest, 'logo_url' | 'saved_at'> & { logo?: Logo };

export interface Logo {
	type: LogoType;
	base64: string;
}

const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type LogoType = (typeof LOGO_TYPES)[number];

/** Data URIs above this are refused; the page shrinks logos to well under it. */
export const MAX_LOGO_BYTES = 1_200_000;
const GRID_TERMS = new Set(['24', '36', '48', '60', '72', '84']);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HOST = /^(?=.{4,120}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const MONEY_LIST = /^\d{1,6}(,\d{1,6}){2}$/;
const RATE = /^\d{1,2}(\.\d{1,2})?$/;
const MAX_ALERTS = 12;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const isLogoType = (value: string): value is LogoType => (LOGO_TYPES as readonly string[]).includes(value);

/** "Jay Hodge Ford" becomes "jayhodgeford.rockstarcrm.app", the usual dealer subdomain. */
export const defaultSubdomain = (dealership: string): string => `${dealership.toLowerCase().replace(/[^a-z0-9]+/g, '')}.rockstarcrm.app`;

export function parseLogo(value: unknown): Logo | 'bad' | undefined {
	if (typeof value !== 'string' || !value) return undefined;
	if (value.length > MAX_LOGO_BYTES) return 'bad';
	const match = /^data:([a-z/+]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
	const type = match?.[1] ?? '';
	if (!match || !isLogoType(type)) return 'bad';
	return { type, base64: match[2] ?? '' };
}

function parseGrid(value: unknown): GridDefaults | string {
	const g = isRecord(value) ? value : {};
	const terms = text(g.terms, 20).replace(/\s/g, '');
	const downs = text(g.down_payments, 40).replace(/[\s$]/g, '');
	const rate = text(g.rate, 6).replace('%', '');
	if (!RATE.test(rate)) return 'Give the grid a fixed rate, like 14.99.';
	const termList = terms.split(',');
	if (termList.length !== 3 || !termList.every(t => GRID_TERMS.has(t))) return 'The grid needs 3 terms, each one of 24, 36, 48, 60, 72 or 84.';
	if (!MONEY_LIST.test(downs)) return 'The grid needs 3 down payments, like 1000,2000,3000.';
	return { rate, rate_display: g.rate_display === 'shown' ? 'shown' : 'hidden', terms, down_payments: downs };
}

export type ParsedDealDesk = { ok: true; input: DealDeskInput } | { ok: false; error: string };

/** Powersports has no subprime build; the desk applies that once it knows the product line. */
export function parseDealDesk(value: unknown): ParsedDealDesk {
	const d = isRecord(value) ? value : {};
	const layout: PaymentLayout = d.layout === 'grid' ? 'grid' : 'adjustable';
	const calculatorType: CalculatorType = d.calculator_type === 'subprime' ? 'subprime' : 'standard';
	const subdomain = text(d.subdomain, 120).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
	if (!HOST.test(subdomain)) return { ok: false, error: 'The Deal Desk needs a subdomain, like jayhodgeford.rockstarcrm.app.' };
	const accent = text(d.accent_color, 7);
	if (accent && !COLOR.test(accent)) return { ok: false, error: 'The accent color must look like #003478, or be left blank.' };
	const rawAlerts = Array.isArray(d.alert_emails) ? d.alert_emails : [];
	const alerts = [...new Set(rawAlerts.map(e => text(e, 120).toLowerCase()).filter(Boolean))].slice(0, MAX_ALERTS);
	const badAlert = alerts.find(e => !EMAIL.test(e));
	if (badAlert) return { ok: false, error: `${badAlert} is not a valid alert email.` };
	if (!alerts.length) return { ok: false, error: 'Add at least one email for the Deal Desk alerts.' };
	const logo = parseLogo(d.logo);
	if (logo === 'bad') return { ok: false, error: 'The logo must be a PNG, JPG or WebP image under about 1 MB.' };
	let grid: GridDefaults | undefined;
	if (layout === 'grid') {
		const parsed = parseGrid(d.grid);
		if (typeof parsed === 'string') return { ok: false, error: parsed };
		grid = parsed;
	}
	return {
		ok: true,
		input: {
			calculator_type: calculatorType,
			layout,
			...(grid ? { grid } : {}),
			accent_color: accent.toLowerCase(),
			subdomain,
			alert_emails: alerts,
			notes: text(d.notes, 1000),
			...(logo ? { logo } : {})
		}
	};
}

export const logoBytes = (logo: Logo): Uint8Array => Uint8Array.from(atob(logo.base64), c => c.charCodeAt(0));

/** The build brief, one line per answer, for the client note and the summary email. */
export function dealDeskLines(desk: DealDeskRequest, product: Pick<ProductForms, 'vertical'>, website: string): Array<[string, string]> {
	const grid = desk.grid;
	return [
		['Calculator', `${product.vertical === 'powersports' ? 'Powersports' : 'Auto'}, ${desk.calculator_type}`],
		['Default layout', desk.layout === 'grid' ? 'Multi-Payment grid (adjustable stays available)' : 'Adjustable (grid stays available)'],
		['Grid', grid ? `rate ${grid.rate}% ${grid.rate_display}, terms ${grid.terms}, down ${grid.down_payments}` : ''],
		['Subdomain', `https://${desk.subdomain} (/home, /quote, /saved-quotes)`],
		['Accent color', desk.accent_color || 'match the logo and website'],
		['Website', website],
		['Logo', desk.logo_url || 'not uploaded'],
		['Alert emails', desk.alert_emails.join(', ')],
		['Webhook', "a new inbound webhook in the dealer's own sub-account"],
		['Notes', desk.notes]
	].filter((line): line is [string, string] => Boolean(line[1]));
}
