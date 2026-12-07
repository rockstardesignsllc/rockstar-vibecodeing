/**
 * The enrollment as Mat's CRM keeps it: the dealer's contact and each staff member's contact in Rockstar Designs,
 * with the same custom fields the old HighLevel enrollment forms filled. Staff contacts get the tags that keep
 * non-dealer marketing away from them.
 */
import type { Env } from '../types';
import * as ghl from './agency';
import { hoursText } from './hours';
import type { EnrolledStaff, Signup } from './signup';

/** Rockstar Designs contact custom field ids. */
export const RD_FIELDS = {
	dealership_name: 'zSl4tPsTal1FByFu9GAa',
	full_address: '2BEODdu7Hug9QFytf8B7',
	dealer_email: 'q5BH8v54JqS5nmEorGvx',
	dealer_phone: 'qSgy1bZzI1cqDPYaDL7x',
	website: 'aMIiFTuSnEnLUaSDsYKa',
	inventory_page: 'A0kU31XR5zTGDJf3sGmH',
	hours: 'LEIVTErOtYKoEM0dZcQr',
	crm_email: 'OBbObUfnT5ekK2yrq0yH',
	legal_name: 'SK0rH293TLXJUP2ws5ss',
	registration_type: 'jp6zDaGabZzspUQFY0SL',
	ein: 'jOfn0gck6KD33eblQJtO',
	billing_name: '1ATDN19Lf4061rUL3pSf',
	billing_phone: 'WQJMXnyHQu7UIZArlaXu',
	billing_email: '5fcCMvend1c3b9VgF21d',
	lead_address: 'XzqtFXxWyTwKu3KW9JA3',
	lead_webhook: 'VpGSLeDubMe74sJeYizr',
	current_crm: 'HVj5r484vDhDFx5YpjRv',
	dealership_type: 'unMRiLH8nf2VefMl6gQh',
	subprime: 'BzLCWp3zqYgEqqqLaMvk',
	inventory_company: 'dQzbiwy6hXbMhFZDT5o1',
	inventory_name: 'pnfBGS6gRlfUGl09vZoT',
	inventory_phone: 'JD1Y3Q9O4aRrfFKW3Cdu',
	inventory_email: '1Fx0lcG75DdtDa4DC8VG',
	staff_title: 'DwcRSiACT5tD2Z6NIe1P',
	staff_schedule: 'lpNsQB6FQ6uG5eScDEmM',
	staff_receives_leads: 'jp1fitF957VNvP8LflME',
	staff_access: 'pr7Yqh5raBFr0B5nAHGi'
} as const;

/** The options of the Business Registration Type dropdown in Rockstar Designs. */
export const REGISTRATION_TYPES = ['Sole Proprietor', 'LLC', 'Corporation', 'Non-Profit', 'Co-operative'] as const;

/** Every dealership person in Rockstar Designs carries these, so they never get Rockstar's non-dealer marketing. */
export const DEALER_PERSON_TAGS = ['dealer', 'dealership', 'dealership customer'];
export const ENROLLED_TAG = 'dealer enrollment submitted';
const SOURCE = 'Dealer Enrollment (dealeronboarding.rockstarcrm.app)';

const field = (id: string, value: string): ghl.CustomFieldValue => ({ id, field_value: value });

const yesNo = (value: boolean | undefined): string => (value === undefined ? '' : value ? 'Yes' : 'No');

export function dealerFields(s: Signup): ghl.CustomFieldValue[] {
	const inv = s.inventory_provider;
	return [
		field(RD_FIELDS.dealership_name, s.dealership),
		field(RD_FIELDS.full_address, s.address_raw),
		field(RD_FIELDS.dealer_email, s.dealer_email),
		field(RD_FIELDS.dealer_phone, s.dealer_phone),
		field(RD_FIELDS.website, s.website),
		field(RD_FIELDS.inventory_page, s.inventory_page),
		field(RD_FIELDS.hours, s.hours),
		field(RD_FIELDS.crm_email, s.crm_email),
		field(RD_FIELDS.legal_name, s.legal_name),
		field(RD_FIELDS.registration_type, s.registration_type),
		field(RD_FIELDS.ein, s.ein),
		field(RD_FIELDS.billing_name, s.billing.name),
		field(RD_FIELDS.billing_phone, s.billing.phone),
		field(RD_FIELDS.billing_email, s.billing.email),
		field(RD_FIELDS.lead_address, s.lead_address ?? ''),
		field(RD_FIELDS.current_crm, s.current_crm ?? ''),
		field(RD_FIELDS.dealership_type, s.dealer_type === 'franchise' ? 'Franchise' : s.dealer_type === 'independent' ? 'Independent' : ''),
		field(RD_FIELDS.subprime, s.dealer_type === 'independent' ? yesNo(s.subprime) : ''),
		field(RD_FIELDS.inventory_company, inv?.company ?? ''),
		field(RD_FIELDS.inventory_name, inv?.name ?? ''),
		field(RD_FIELDS.inventory_phone, inv?.phone ?? ''),
		field(RD_FIELDS.inventory_email, inv?.email ?? '')
	];
}

/** The person who filled in the dealer enrollment. */
export const saveDealerContact = (env: Env, s: Signup): Promise<string> =>
	ghl.upsertOwnContact(env, {
		first: s.main.first,
		last: s.main.last,
		email: s.main.email,
		phone: s.main.phone,
		company: s.dealership,
		address: { street: s.address.address, city: s.address.city, state: s.address.state, postal_code: s.address.postal_code, country: s.address.country },
		website: s.website,
		source: SOURCE,
		fields: dealerFields(s),
		tags: [ENROLLED_TAG, ...DEALER_PERSON_TAGS]
	});

export const saveStaffContact = (env: Env, s: Signup, member: EnrolledStaff): Promise<string> =>
	ghl.upsertOwnContact(env, {
		first: member.first,
		last: member.last,
		email: member.email,
		phone: member.phone,
		company: s.dealership,
		source: SOURCE,
		fields: [
			field(RD_FIELDS.dealership_name, s.dealership),
			field(RD_FIELDS.staff_title, member.title),
			field(RD_FIELDS.staff_schedule, hoursText(member.hours)),
			field(RD_FIELDS.staff_receives_leads, yesNo(member.receives_leads)),
			field(RD_FIELDS.staff_access, member.role === 'admin' ? 'Administrator' : 'User')
		],
		tags: DEALER_PERSON_TAGS
	});

/** The enrollment as a contact note, so everything is on the contact even where no field holds it. */
export function enrollmentNote(s: Signup): string {
	const inv = s.inventory_provider;
	const lines: Array<[string, string]> = [
		['Dealership', s.dealership],
		['Type', s.dealer_type === 'franchise' ? 'Franchise' : 'Independent'],
		['Sub-prime specialist', s.dealer_type === 'independent' ? yesNo(s.subprime) : ''],
		['Address', s.address_raw],
		['Phone', s.dealer_phone],
		['Email', s.dealer_email],
		['Website', s.website],
		['Inventory page', s.inventory_page],
		['Hours', s.hours],
		['Time zone', s.timezone],
		['Current CRM', s.current_crm ?? ''],
		['CRM ADF/XML email', s.crm_email],
		['Lead providers', s.lead_providers.join(', ')],
		['Inventory provider', inv ? [inv.company, inv.name, inv.phone, inv.email].filter(Boolean).join(', ') : ''],
		['Legal name', s.legal_name],
		['Registration type', s.registration_type],
		['EIN', s.ein],
		['Billing contact', [s.billing.name, s.billing.phone, s.billing.email].filter(Boolean).join(', ')],
		['Lead address made', s.lead_address ?? '']
	];
	return `DEALER ENROLLMENT (${s.submitted_at})\n${lines.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')}`;
}
