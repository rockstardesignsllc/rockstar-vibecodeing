/**
 * The signup forms each product line uses, and where their answers live. All forms are in the Rockstar Designs
 * sub-account. To add Powersports later: add an entry with its dealer form, staff form and field ids, and pick its
 * snapshot on the review page the first time (the choice is remembered per product).
 */
export interface ProductForms {
	key: string;
	label: string;
	/** Picks the Deal Desk build: powersports has no subprime version. */
	vertical: 'auto' | 'powersports';
	/** The one form per dealership with the business details. */
	dealer_form_id: string;
	/** The form each staff member fills in. Matched to the dealership by the dealership name field. */
	staff_form_id: string;
	/** Tag added to the client's contact in Rockstar Designs once the sub-account exists. */
	created_tag: string;
	fields: {
		dealership_name: string;
		/** The free-text address box. HighLevel's built-in address fields win when the form has them. */
		address: string;
		dealer_email: string;
		dealer_phone: string;
		website: string;
		inventory_page: string;
		hours: string;
		crm_email: string;
		lead_providers: string;
		legal_name: string;
		registration_type: string;
		ein: string;
		billing_name: string;
		billing_phone: string;
		billing_email: string;
		staff_title: string;
		staff_schedule: string;
	};
}

export const PRODUCTS: Record<string, ProductForms> = {
	auto: {
		key: 'auto',
		label: 'Auto',
		vertical: 'auto',
		dealer_form_id: 'XWUcwgqIG5LiuOE1SNNy', // Dealer Enrollment AI (aifordealers.com/signup-ai-enrollment)
		staff_form_id: 'kXyt1slyN5KZAxf2O5tj', // Dealership Staff Enrollment (aifordealers.com/staff-enrollment)
		created_tag: 'sub-account created',
		fields: {
			dealership_name: 'zSl4tPsTal1FByFu9GAa',
			address: '2BEODdu7Hug9QFytf8B7',
			dealer_email: 'q5BH8v54JqS5nmEorGvx',
			dealer_phone: 'qSgy1bZzI1cqDPYaDL7x',
			website: 'aMIiFTuSnEnLUaSDsYKa',
			inventory_page: 'A0kU31XR5zTGDJf3sGmH',
			hours: 'LEIVTErOtYKoEM0dZcQr',
			crm_email: 'OBbObUfnT5ekK2yrq0yH',
			lead_providers: 'ZgD3E4v96F45zugf3uTd',
			legal_name: 'SK0rH293TLXJUP2ws5ss',
			registration_type: 'jp6zDaGabZzspUQFY0SL',
			ein: 'jOfn0gck6KD33eblQJtO',
			billing_name: '1ATDN19Lf4061rUL3pSf',
			billing_phone: 'WQJMXnyHQu7UIZArlaXu',
			billing_email: '5fcCMvend1c3b9VgF21d',
			staff_title: 'DwcRSiACT5tD2Z6NIe1P',
			staff_schedule: 'lpNsQB6FQ6uG5eScDEmM'
		}
	}
};

/** Titles that get an admin login in the new sub-account. Everyone else starts as a regular user. */
export const ADMIN_TITLES = /\b(gm|general manager|owner|dealer principal|president|ceo|coo|gsm|general sales manager|director)\b/i;
