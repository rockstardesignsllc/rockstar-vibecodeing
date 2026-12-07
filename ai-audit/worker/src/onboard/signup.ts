/** Turns HighLevel form submissions into signups and staff members. */
import type { DealDeskRequest } from './dealdesk';
import type { WeekHours } from './hours';
import type { ProductForms } from './products';

export interface Person {
	first: string;
	last: string;
	email: string;
	phone: string;
}

export interface StaffMember extends Person {
	submission_id: string;
	title: string;
	schedule: string;
	submitted_at: string;
}

export interface Address {
	address: string;
	city: string;
	state: string;
	postal_code: string;
	country: string;
}

export type DealerType = 'franchise' | 'independent';
export type AccessRole = 'admin' | 'user';

export interface InventoryProvider {
	company: string;
	name: string;
	phone: string;
	email: string;
}

/** A staff member added on the enrollment site's staff page. */
export interface EnrolledStaff extends Person {
	title: string;
	hours: WeekHours;
	receives_leads: boolean;
	role: AccessRole;
	added_at: string;
	/** Their contact in Rockstar Designs, once saved there. */
	contact_id?: string;
}

/** What the sub-account setup step (calendar, reminders, staff contacts, lead routing) has done so far. */
export interface LocationSetup {
	calendar_id?: string;
	/** User ids whose availability schedule is made. */
	schedules: string[];
	notifications: boolean;
	staff_tagged: string[];
	lead_routing: boolean;
	done: string[];
	errors: string[];
	ran_at: string;
}

export interface WelcomeEmail {
	subject: string;
	/** Plain paragraphs as Mat edits them; turned into HTML when sent. */
	text: string;
	sent_at?: string;
	sent_to?: string;
}

export type SignupStatus = 'pending' | 'creating' | 'created' | 'failed' | 'dismissed';

export interface CreatedUser {
	email: string;
	name: string;
	role: AccessRole;
	receives_leads?: boolean;
	id?: string;
	error?: string;
}

export interface Signup {
	id: string;
	product: string;
	token: string;
	submitted_at: string;
	contact_id: string;
	dealership: string;
	legal_name: string;
	registration_type: string;
	ein: string;
	address_raw: string;
	address: Address;
	dealer_phone: string;
	dealer_email: string;
	website: string;
	inventory_page: string;
	hours: string;
	crm_email: string;
	lead_providers: string[];
	timezone: string;
	main: Person;
	billing: { name: string; phone: string; email: string };
	pdf_url: string;
	status: SignupStatus;
	notified?: boolean;
	location_id?: string;
	location_name?: string;
	users?: CreatedUser[];
	approved_at?: string;
	last_error?: string;
	deal_desk?: DealDeskRequest;
	/** Secret in the public logo address, apart from the review token so the logo link grants nothing else. */
	logo_token?: string;
	/** `web` = the enrollment site (dealeronboarding.rockstarcrm.app); missing = the old HighLevel form. */
	source?: 'web';
	dealer_type?: DealerType;
	/** Asked of independent dealers only. */
	subprime?: boolean;
	current_crm?: string;
	inventory_provider?: InventoryProvider;
	week_hours?: WeekHours;
	/** The address made for this dealer's lead providers, e.g. jayhodgeford@leads.rockstarcrm.app. */
	lead_address?: string;
	/** Secret in the reusable staff page link. */
	staff_key?: string;
	staff_members?: EnrolledStaff[];
	/** The logo sent with the enrollment, for the Deal Desk. */
	logo_url?: string;
	/** Sub-account features (HighLevel location permissions) Mat left on at approval. */
	features?: string[];
	features_error?: string;
	welcome?: WelcomeEmail;
	setup?: LocationSetup;
}

/** One submission as HighLevel's form submissions list returns it. */
export interface Submission {
	id: string;
	contactId?: string;
	createdAt?: string;
	name?: string;
	email?: string;
	pdfUrl?: string;
	others?: Record<string, unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

export const isSubmission = (value: unknown): value is Submission => isRecord(value) && typeof value.id === 'string';

/** A US number as +1XXXXXXXXXX, an international one as + and its digits, else the text as given. */
export function normalPhone(raw: string): string {
	const digits = raw.replace(/\D/g, '');
	if (digits.length === 10) return `+1${digits}`;
	if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
	if (raw.trim().startsWith('+') && digits.length >= 8 && digits.length <= 15) return `+${digits}`;
	return raw.trim();
}

export function normalWebsite(raw: string): string {
	const site = raw.trim();
	if (!site) return '';
	return /^https?:\/\//i.test(site) ? site : `https://${site}`;
}

/** Dealership names compared loosely, so "Jay Hodge Ford" and "jay hodge ford " match. */
export const nameKey = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const US_STATES =
	'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC';
const STATE = new RegExp(`\\b(${US_STATES.split(' ').join('|')})\\b\\.?\\s*(\\d{5}(?:-\\d{4})?)?\\s*$`, 'i');

/**
 * Best effort split of a one-line US address ("948 AR-287, Morrilton, AR 72110"). Whatever can't be split stays in
 * the street line, and the review page lets Mat fix it before anything is created.
 */
export function splitAddress(raw: string): Address {
	const text = raw.replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ').trim().replace(/,?\s*(USA|United States)\.?$/i, '');
	const empty: Address = { address: text, city: '', state: '', postal_code: '', country: 'US' };
	const match = STATE.exec(text);
	if (!match || match.index === 0) return empty;
	const before = text.slice(0, match.index).replace(/,\s*$/, '');
	const parts = before.split(',').map(p => p.trim()).filter(Boolean);
	if (parts.length < 2) return empty;
	const city = parts.pop() ?? '';
	return { address: parts.join(', '), city, state: (match[1] ?? '').toUpperCase(), postal_code: match[2] ?? '', country: 'US' };
}

/**
 * HighLevel's built-in Street Address, City, State and Postal Code form fields, when the form has them. Otherwise the
 * free-text address box is split as well as it can be.
 */
function readAddress(o: Record<string, unknown>, freeText: string): { raw: string; address: Address } {
	const street = str(o.address1) || freeText;
	const city = str(o.city);
	const state = str(o.state);
	const postal = str(o.postal_code);
	if (!str(o.address1) && !city && !state && !postal) return { raw: freeText, address: splitAddress(freeText) };
	const country = str(o.country).toUpperCase();
	const raw = [street, city, [state, postal].filter(Boolean).join(' ')].filter(Boolean).join(', ');
	return { raw, address: { address: street, city, state: state.length === 2 ? state.toUpperCase() : state, postal_code: postal, country: country.length === 2 ? country : 'US' } };
}

const providers = (value: unknown): string[] => (isRecord(value) ? Object.values(value).map(str).filter(Boolean) : []);

/** "America/Chicago (GMT-06:00)" becomes "America/Chicago". */
const timezone = (value: unknown): string => str(value).split(' ')[0] ?? '';

export function readSignup(product: ProductForms, sub: Submission, token: string): Signup {
	const o = sub.others ?? {};
	const f = product.fields;
	const get = (id: string): string => str(o[id]);
	const place = readAddress(o, get(f.address));
	return {
		id: sub.id,
		product: product.key,
		token,
		submitted_at: sub.createdAt ?? new Date().toISOString(),
		contact_id: sub.contactId ?? '',
		dealership: get(f.dealership_name) || str(sub.name),
		legal_name: get(f.legal_name),
		registration_type: get(f.registration_type),
		ein: get(f.ein),
		address_raw: place.raw,
		address: place.address,
		dealer_phone: normalPhone(get(f.dealer_phone)),
		dealer_email: get(f.dealer_email).toLowerCase(),
		website: normalWebsite(get(f.website)),
		inventory_page: get(f.inventory_page),
		hours: get(f.hours),
		crm_email: get(f.crm_email),
		lead_providers: providers(o[f.lead_providers]),
		timezone: timezone(o.Timezone),
		main: {
			first: str(o.first_name),
			last: str(o.last_name),
			email: (str(o.email) || str(sub.email)).toLowerCase(),
			phone: normalPhone(str(o.phone))
		},
		billing: { name: get(f.billing_name), phone: normalPhone(get(f.billing_phone)), email: get(f.billing_email).toLowerCase() },
		pdf_url: sub.pdfUrl ?? '',
		status: 'pending'
	};
}

export function readStaff(product: ProductForms, sub: Submission): StaffMember & { dealership: string } {
	const o = sub.others ?? {};
	return {
		submission_id: sub.id,
		dealership: str(o[product.fields.dealership_name]),
		first: str(o.first_name),
		last: str(o.last_name),
		email: (str(o.email) || str(sub.email)).toLowerCase(),
		phone: normalPhone(str(o.phone)),
		title: str(o[product.fields.staff_title]),
		schedule: str(o[product.fields.staff_schedule]),
		submitted_at: sub.createdAt ?? ''
	};
}
