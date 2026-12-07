/**
 * Reads what the enrollment site (dealeronboarding.rockstarcrm.app) sends: the dealer enrollment and the staff
 * members added on the staff page. Each reader returns the cleaned answers or the first problem in plain words for
 * the person filling it in.
 */
import { parseLogo, type Logo } from './dealdesk';
import { hoursText, isOpenSomeDay, parseHours, type WeekHours } from './hours';
import { REGISTRATION_TYPES } from './rockstar';
import { normalPhone, normalWebsite, type Address, type DealerType, type EnrolledStaff, type InventoryProvider, type Person } from './signup';

export const MAX_STAFF = 40;
const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const STATE = /^[A-Z]{2}$/;
const ZIP = /^\d{5}(-\d{4})?$/;
const TIMEZONE = /^[A-Za-z]+(?:\/[A-Za-z0-9_+-]+){1,2}$/;
const MAX_PROVIDERS = 20;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max = 200): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const sub = (value: unknown, key: string): Record<string, unknown> => (isRecord(value) && isRecord(value[key]) ? value[key] : {});
const isUsPhone = (phone: string): boolean => /^\+\d{8,15}$/.test(phone);

export interface DealerEnrollment {
	dealership: string;
	legal_name: string;
	registration_type: string;
	ein: string;
	dealer_type: DealerType;
	subprime: boolean;
	address: Address;
	address_raw: string;
	dealer_phone: string;
	dealer_email: string;
	website: string;
	inventory_page: string;
	timezone: string;
	week_hours: WeekHours;
	hours: string;
	current_crm: string;
	crm_email: string;
	lead_providers: string[];
	inventory_provider: InventoryProvider;
	main: Person & { title: string };
	billing: { name: string; phone: string; email: string };
	logo?: Logo;
}

export type Read<T> = { ok: true; value: T } | { ok: false; error: string };

const bad = <T>(error: string): Read<T> => ({ ok: false, error });

function person(value: Record<string, unknown>, whose: string): Read<Person> {
	const p: Person = {
		first: text(value.first, 60),
		last: text(value.last, 60),
		email: text(value.email, 120).toLowerCase(),
		phone: normalPhone(text(value.phone, 30))
	};
	if (!p.first || !p.last) return bad(`${whose} needs a first and last name.`);
	if (!EMAIL.test(p.email)) return bad(`${whose} needs a valid email address.`);
	if (!isUsPhone(p.phone)) return bad(`${whose} needs a valid mobile number.`);
	return { ok: true, value: p };
}

export function readDealerEnrollment(body: Record<string, unknown>): Read<DealerEnrollment> {
	const dealership = text(body.dealership, 100);
	if (dealership.length < 2) return bad('Enter the dealership name.');
	const dealerType = body.dealer_type === 'franchise' ? 'franchise' : body.dealer_type === 'independent' ? 'independent' : null;
	if (!dealerType) return bad('Choose Franchise or Independent.');
	if (dealerType === 'independent' && body.subprime !== 'yes' && body.subprime !== 'no') return bad('Tell us whether you specialize in sub-prime financing.');

	const a = sub(body, 'address');
	const address: Address = {
		address: text(a.street, 150),
		city: text(a.city, 80),
		state: text(a.state, 2).toUpperCase(),
		postal_code: text(a.postal_code, 10),
		country: 'US'
	};
	if (!address.address || !address.city) return bad('Enter the dealership street address and city.');
	if (!STATE.test(address.state)) return bad('Choose the state.');
	if (!ZIP.test(address.postal_code)) return bad('Enter a 5-digit ZIP code.');

	const dealerPhone = normalPhone(text(body.dealer_phone, 30));
	if (!isUsPhone(dealerPhone)) return bad('Enter the dealership phone number.');
	const dealerEmail = text(body.dealer_email, 120).toLowerCase();
	if (!EMAIL.test(dealerEmail)) return bad('Enter a valid dealership email address.');
	const website = normalWebsite(text(body.website, 200));
	if (!website) return bad('Enter the dealership website.');
	const timezone = text(body.timezone, 60);
	if (!TIMEZONE.test(timezone)) return bad('Choose the dealership time zone.');

	const hours = parseHours(body.hours, 'Dealership hours');
	if (typeof hours === 'string') return bad(hours);
	if (!isOpenSomeDay(hours)) return bad('Enter the dealership hours for at least one day.');

	const crmEmail = text(body.crm_email, 120).toLowerCase();
	if (crmEmail && !EMAIL.test(crmEmail)) return bad('The CRM ADF/XML email does not look like an email address.');

	const inv = sub(body, 'inventory_provider');
	const inventory: InventoryProvider = {
		company: text(inv.company, 100),
		name: text(inv.name, 100),
		phone: normalPhone(text(inv.phone, 30)),
		email: text(inv.email, 120).toLowerCase()
	};
	if (!inventory.company) return bad('Enter your inventory provider company.');
	if (inventory.email && !EMAIL.test(inventory.email)) return bad("The inventory provider contact's email does not look right.");

	const main = person(sub(body, 'main'), 'Your contact info');
	if (!main.ok) return main;

	const b = sub(body, 'billing');
	const billing = { name: text(b.name, 100), phone: normalPhone(text(b.phone, 30)), email: text(b.email, 120).toLowerCase() };
	if (billing.email && !EMAIL.test(billing.email)) return bad("The billing contact's email does not look right.");

	const registration = text(body.registration_type, 40);
	if (registration && !(REGISTRATION_TYPES as readonly string[]).includes(registration)) return bad('Choose the business registration type from the list.');

	const providers = Array.isArray(body.lead_providers) ? body.lead_providers.map(p => text(p, 80)).filter(Boolean).slice(0, MAX_PROVIDERS) : [];
	const logo = parseLogo(body.logo);
	if (logo === 'bad') return bad('The logo must be a PNG, JPG or WebP image under about 1 MB.');

	return {
		ok: true,
		value: {
			dealership,
			legal_name: text(body.legal_name, 120),
			registration_type: registration,
			ein: text(body.ein, 20),
			dealer_type: dealerType,
			subprime: dealerType === 'independent' && body.subprime === 'yes',
			address,
			address_raw: `${address.address}, ${address.city}, ${address.state} ${address.postal_code}`,
			dealer_phone: dealerPhone,
			dealer_email: dealerEmail,
			website,
			inventory_page: normalWebsite(text(body.inventory_page, 300)),
			timezone,
			week_hours: hours,
			hours: hoursText(hours),
			current_crm: text(body.current_crm, 80),
			crm_email: crmEmail,
			lead_providers: providers,
			inventory_provider: inventory,
			main: { ...main.value, title: text(sub(body, 'main').title, 80) },
			billing,
			...(logo ? { logo } : {})
		}
	};
}

/** The staff members from one save of the staff page. Emails already on the list are updated, not added twice. */
export function readStaff(body: Record<string, unknown>, now: string): Read<EnrolledStaff[]> {
	const rows = Array.isArray(body.staff) ? body.staff.filter(isRecord) : [];
	if (!rows.length) return bad('Add at least one staff member.');
	if (rows.length > MAX_STAFF) return bad(`Add up to ${MAX_STAFF} staff members at a time.`);
	const staff: EnrolledStaff[] = [];
	for (const [i, row] of rows.entries()) {
		const who = `Staff member ${i + 1}`;
		const p = person(row, who);
		if (!p.ok) return p;
		if (staff.some(s => s.email === p.value.email)) return bad(`${p.value.email} is on the list twice.`);
		const hours = parseHours(row.hours, `${p.value.first}'s hours`);
		if (typeof hours === 'string') return bad(hours);
		const receivesLeads = row.receives_leads === true;
		if (receivesLeads && !isOpenSomeDay(hours)) return bad(`${p.value.first} receives leads, so enter their working hours.`);
		staff.push({
			...p.value,
			title: text(row.title, 80),
			hours,
			receives_leads: receivesLeads,
			role: row.role === 'admin' ? 'admin' : 'user',
			added_at: now
		});
	}
	return { ok: true, value: staff };
}

/** "Jay Hodge Ford" becomes "jayhodgeford", the part before @leads.rockstarcrm.app. */
export const leadAddressName = (dealership: string): string =>
	dealership
		.toLowerCase()
		.replace(/&/g, 'and')
		.replace(/[^a-z0-9]+/g, '')
		.slice(0, 40) || 'dealer';

export const LEAD_DOMAIN = 'leads.rockstarcrm.app';
const LEAD_ADDRESS = /^[a-z0-9][a-z0-9._-]{1,40}@leads\.rockstarcrm\.app$/;
export const isLeadAddress = (address: string): boolean => LEAD_ADDRESS.test(address);
