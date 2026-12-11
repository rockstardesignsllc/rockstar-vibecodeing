import { DurableObject } from 'cloudflare:workers';
import { sameText } from '../admin';
import { routerStub } from '../adf/stubs';
import { notifyMat } from '../coachdemo';
import type { Env } from '../types';
import { ACCESS_SUMMARY, accessFor, defaultFeatures, LOCATION_FEATURES, MANUAL_FEATURES } from './access';
import * as ghl from './agency';
import { dealDeskLines, defaultSubdomain, type DealDeskInput, type DealDeskRequest, type Logo } from './dealdesk';
import { approvedEmail, dealDeskEmail, reviewEmail, staffAddedEmail, welcomeDraft, welcomeHtml } from './emails';
import { leadAddressName, type DealerEnrollment } from './enroll';
import { withinHours, type WeekHours } from './hours';
import * as place from './location';
import { ADMIN_TITLES, PRODUCTS, type ProductForms } from './products';
import { enrollmentNote, RD_FIELDS, saveDealerContact, saveStaffContact } from './rockstar';
import { nameKey, readSignup, readStaff, type CreatedUser, type EnrolledStaff, type LocationSetup, type Signup, type StaffMember } from './signup';

const SIGNUP = 'signup:';
const SNAPSHOT_DEFAULT = 'snapshot:';
const LOGO = 'logo:';
/** The dealer sub-account's own Private Integration token, kept apart from the signup so no page ever shows it. */
const LOCATION_TOKEN = 'loctoken:';
/** Enrollments from the web site use the Auto product line until Powersports gets its own site. */
const WEB_PRODUCT = 'auto';
const LAST_POLL = 'last_poll';
/** How far back each check looks. Submissions already seen are skipped, so overlap is harmless. */
const LOOK_BACK_DAYS = 7;
/** Staff forms filled in up to this long before the dealer form still count for that dealership. */
const STAFF_BEFORE_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The single instance that holds every signup. */
export const DESK_NAME = 'all';

export type DeskResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string };

export interface ReviewData {
	signup: Signup;
	/** Link the dealer uses to add staff, for the web enrollment. */
	staff_link: string;
	welcome: { subject: string; text: string; sent_at?: string; sent_to?: string };
	features: ReadonlyArray<{ key: string; label: string }>;
	default_features: string[];
	manual_features: readonly string[];
	access_summary: typeof ACCESS_SUMMARY;
	/** True once a sub-account token was saved for the setup step. */
	location_connected: boolean;
	product_label: string;
	product_vertical: ProductForms['vertical'];
	default_subdomain: string;
	staff: StaffMember[];
	snapshots: ghl.Snapshot[];
	default_snapshot: string;
	duplicates: ghl.LocationSummary[];
	agency_ready: boolean;
	warnings: string[];
}

export interface ApproveInput {
	location: Omit<ghl.NewLocation, 'snapshot_id' | 'prospect'>;
	snapshot_id: string;
	users: ghl.NewUser[];
	allow_duplicate: boolean;
	deal_desk?: DealDeskInput;
	/** Sub-account features to leave on. Missing = leave HighLevel's defaults. */
	features?: string[];
}

export interface ConnectInput {
	/** The sub-account's Private Integration token. Empty = use the one saved before. */
	location_token: string;
	/** The inbound webhook of the sub-account's "ADF/XML Leads (intake)" workflow. */
	webhook: string;
}

export interface EnrollResult {
	id: string;
	dealership: string;
	lead_address: string;
	staff_key: string;
}

export interface StaffPage {
	dealership: string;
	staff: Array<{ first: string; last: string; title: string; role: string; receives_leads: boolean }>;
}

export interface PollSummary {
	checked_at: string;
	new_signups: string[];
	errors: string[];
}

const randomToken = (): string => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const fail = <T>(status: number, error: string): DeskResult<T> => ({ ok: false, status, error });

export const reviewUrl = (env: Env, signup: Pick<Signup, 'id' | 'token'>): string =>
	`${env.COACH_BASE_URL}/coach/setup/onboard/${signup.id}?t=${signup.token}`;

/** The enrollment site. */
export const ENROLL_ORIGIN = 'https://dealeronboarding.rockstarcrm.app';

export const staffUrl = (signup: Pick<Signup, 'id' | 'staff_key'>): string => `${ENROLL_ORIGIN}/staff/${signup.id}?k=${signup.staff_key ?? ''}`;

const randomId = (): string => `web-${[...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('')}`;

export const logoUrl = (env: Env, signup: Pick<Signup, 'id'>, logoToken: string): string =>
	`${env.COACH_BASE_URL}/coach/logo/${signup.id}?t=${logoToken}`;

const deskNote = (desk: DealDeskRequest, product: ProductForms, signup: Signup): string =>
	`DEAL DESK TO BUILD (${desk.saved_at})\n${dealDeskLines(desk, product, signup.website).map(([k, v]) => `${k}: ${v}`).join('\n')}`;

export const roleFor = (title: string): 'admin' | 'user' => (ADMIN_TITLES.test(title) ? 'admin' : 'user');

/**
 * New client onboarding. A cron trigger asks this object to check the signup forms; each new dealer signup is kept
 * here and Mat gets an email with a review link. Nothing is created in HighLevel until he presses Approve.
 */
export class OnboardDesk extends DurableObject<Env> {
	private async signup(id: string): Promise<Signup | undefined> {
		return this.ctx.storage.get<Signup>(SIGNUP + id);
	}

	private async save(signup: Signup): Promise<void> {
		await this.ctx.storage.put(SIGNUP + signup.id, signup);
	}

	private async checked(id: string, token: string): Promise<DeskResult<Signup>> {
		const signup = await this.signup(id);
		if (!signup || !token || !sameText(token, signup.token)) return fail(404, 'This signup was not found. Use the link in the newest email.');
		return { ok: true, value: signup };
	}

	/** Keeps the Deal Desk answers on the signup. A new logo replaces the old one; without one the old logo stays. */
	private async keepDealDesk(signup: Signup, product: ProductForms, input: DealDeskInput): Promise<Signup> {
		const { logo, ...answers } = input;
		if (product.vertical === 'powersports') answers.calculator_type = 'standard';
		const logoToken = signup.logo_token ?? randomToken();
		if (logo) await this.ctx.storage.put(LOGO + signup.id, logo);
		const hasLogo = Boolean(logo) || Boolean(signup.deal_desk?.logo_url) || Boolean(signup.logo_url);
		const desk: DealDeskRequest = { ...answers, logo_url: hasLogo ? logoUrl(this.env, signup, logoToken) : '', saved_at: new Date().toISOString() };
		const saved: Signup = { ...signup, deal_desk: desk, logo_token: logoToken };
		await this.save(saved);
		return saved;
	}

	/** The dealer logo, for its public address. */
	async logo(id: string, logoToken: string): Promise<Logo | null> {
		const signup = await this.signup(id);
		if (!signup?.logo_token || !logoToken || !sameText(logoToken, signup.logo_token)) return null;
		return (await this.ctx.storage.get<Logo>(LOGO + id)) ?? null;
	}

	/**
	 * A dealer enrollment from the enrollment site. It is saved at once, its lead address is made (leads to it are held
	 * until the sub-account is connected), and the CRM contact and Mat's review email follow without making the dealer
	 * wait.
	 */
	async enroll(input: DealerEnrollment): Promise<EnrollResult> {
		const id = randomId();
		const now = new Date().toISOString();
		const { logo, ...answers } = input;
		const claimed = await routerStub(this.env).claimAddress(leadAddressName(answers.dealership), leadAddressName(answers.address.city), answers.dealership, answers.crm_email);
		let signup: Signup = {
			id,
			product: WEB_PRODUCT,
			token: randomToken(),
			submitted_at: now,
			contact_id: '',
			dealership: answers.dealership,
			legal_name: answers.legal_name,
			registration_type: answers.registration_type,
			ein: answers.ein,
			address_raw: answers.address_raw,
			address: answers.address,
			dealer_phone: answers.dealer_phone,
			dealer_email: answers.dealer_email,
			website: answers.website,
			inventory_page: answers.inventory_page,
			hours: answers.hours,
			crm_email: answers.crm_email,
			lead_providers: answers.lead_providers,
			timezone: answers.timezone,
			main: { first: answers.main.first, last: answers.main.last, email: answers.main.email, phone: answers.main.phone },
			billing: answers.billing,
			pdf_url: '',
			status: 'pending',
			source: 'web',
			dealer_type: answers.dealer_type,
			subprime: answers.subprime,
			current_crm: answers.current_crm,
			inventory_provider: answers.inventory_provider,
			week_hours: answers.week_hours,
			lead_address: claimed.address,
			staff_key: randomToken(),
			staff_members: [
				{
					...answers.main,
					title: answers.main.title || 'Main contact',
					hours: answers.week_hours,
					receives_leads: false,
					role: 'admin',
					added_at: now
				}
			]
		};
		if (logo) {
			signup.logo_token = randomToken();
			signup.logo_url = logoUrl(this.env, signup, signup.logo_token);
			await this.ctx.storage.put(LOGO + id, logo);
		}
		await this.save(signup);
		this.ctx.waitUntil(this.afterEnroll(id));
		return { id, dealership: signup.dealership, lead_address: claimed.address, staff_key: signup.staff_key ?? '' };
	}

	/** Saves the enrollment to Rockstar Designs and emails Mat. Failures are logged and noted on the review page. */
	/**
	 * Re-reads the signup and saves one change to it. Background steps wait on HighLevel between reads, and the staff
	 * page can save in the meantime, so a step never writes back a copy it read before such a wait.
	 */
	private async update(id: string, change: (current: Signup) => Signup): Promise<Signup | undefined> {
		const current = await this.signup(id);
		if (!current) return undefined;
		const next = change(current);
		await this.save(next);
		return next;
	}

	private async afterEnroll(id: string): Promise<void> {
		const signup = await this.signup(id);
		if (!signup) return;
		const product = PRODUCTS[signup.product];
		try {
			const contactId = await saveDealerContact(this.env, signup);
			await this.update(id, current => ({ ...current, contact_id: contactId }));
			await ghl.noteContact(this.env, contactId, enrollmentNote(signup));
		} catch (error) {
			console.error('onboard: saving the enrollment to Rockstar Designs failed', error);
			await this.update(id, current => ({ ...current, last_error: `Saving to Rockstar Designs failed: ${message(error)}` }));
		}
		const latest = await this.signup(id);
		if (product && latest) await this.notify(latest, product);
	}

	private async staffSignup(id: string, key: string): Promise<DeskResult<Signup>> {
		const signup = await this.signup(id);
		if (!signup?.staff_key || !key || !sameText(key, signup.staff_key) || signup.status === 'dismissed') return fail(404, 'This staff link was not found. Use the link from your enrollment.');
		return { ok: true, value: signup };
	}

	/** What the staff page shows: the dealership and who is already on the list (no contact details). */
	async staffPage(id: string, key: string): Promise<DeskResult<StaffPage>> {
		const found = await this.staffSignup(id, key);
		if (!found.ok) return found;
		const s = found.value;
		return {
			ok: true,
			value: {
				dealership: s.dealership,
				staff: (s.staff_members ?? []).map(m => ({ first: m.first, last: m.last, title: m.title, role: m.role, receives_leads: m.receives_leads }))
			}
		};
	}

	/**
	 * Staff from the staff page. A known email is updated in place. Each one is saved to Rockstar Designs with the
	 * dealer tags; when the sub-account already exists, Mat is told so he can make their logins.
	 */
	async addStaff(id: string, key: string, staff: EnrolledStaff[]): Promise<DeskResult<StaffPage>> {
		const found = await this.staffSignup(id, key);
		if (!found.ok) return found;
		const list = [...(found.value.staff_members ?? [])];
		for (const member of staff) {
			const at = list.findIndex(m => m.email === member.email);
			if (at >= 0) list[at] = { ...member, contact_id: list[at]?.contact_id };
			else list.push(member);
		}
		await this.save({ ...found.value, staff_members: list });
		this.ctx.waitUntil(this.afterStaff(id, staff.map(m => m.email)));
		return this.staffPage(id, key);
	}

	private async afterStaff(id: string, emails: string[]): Promise<void> {
		const before = await this.signup(id);
		if (!before) return;
		const saved = new Map<string, string>();
		for (const member of before.staff_members ?? []) {
			if (!emails.includes(member.email)) continue;
			try {
				saved.set(member.email, await saveStaffContact(this.env, before, member));
			} catch (error) {
				console.error('onboard: saving a staff contact to Rockstar Designs failed', error);
			}
		}
		const signup = await this.update(id, current => ({
			...current,
			staff_members: (current.staff_members ?? []).map(m => (saved.has(m.email) ? { ...m, contact_id: saved.get(m.email) } : m))
		}));
		if (!signup) return;
		const members = signup.staff_members ?? [];
		if (signup.status === 'created' || signup.location_id) {
			try {
				const email = staffAddedEmail(signup, members.filter(m => emails.includes(m.email)), reviewUrl(this.env, signup));
				await notifyMat(this.env, email.subject, email.html);
			} catch (error) {
				console.error('onboard: staff added email failed', error);
			}
		}
	}

	/** Changes the dealer's lead address while nothing is connected to it yet. */
	async setLeadAddress(id: string, token: string, address: string): Promise<DeskResult<Signup>> {
		const found = await this.checked(id, token);
		if (!found.ok) return found;
		const signup = found.value;
		if (signup.setup?.lead_routing) return fail(409, 'Leads already flow to this address. Change it on the lead dashboard instead.');
		const router = routerStub(this.env);
		const current = signup.lead_address ? await router.dealerAddress(signup.lead_address) : null;
		if (signup.lead_address === address) return { ok: true, value: signup };
		const saved = await router.saveDealer(
			current
				? { ...current, address }
				: { address, name: signup.dealership, location_id: '', webhook: '', handler: 'cloudflare', crm_email: signup.crm_email, crm_vendor_code: '', summary_emails: [], quiet_hours: 0, paused: false, first_touch_calendar_id: '', booking_url: '' },
			current?.address ?? ''
		);
		if (typeof saved === 'string') return fail(409, saved);
		const next: Signup = { ...signup, lead_address: address, welcome: signup.welcome?.sent_at ? signup.welcome : undefined };
		await this.save(next);
		if (next.contact_id) {
			try {
				await ghl.setOwnFields(this.env, next.contact_id, [{ id: RD_FIELDS.lead_address, field_value: address }]);
			} catch (error) {
				console.error('onboard: saving the lead address to the contact failed', error);
			}
		}
		return { ok: true, value: next };
	}

	/** Keeps Mat's edits to the welcome email draft. */
	async saveWelcome(id: string, token: string, subject: string, text: string): Promise<DeskResult<Signup>> {
		const found = await this.checked(id, token);
		if (!found.ok) return found;
		const next: Signup = { ...found.value, welcome: { ...found.value.welcome, subject, text } };
		await this.save(next);
		return { ok: true, value: next };
	}

	/** Sends the welcome email to the person who enrolled, from Rockstar Designs so it stays in their conversation. */
	async sendWelcome(id: string, token: string, subject: string, text: string): Promise<DeskResult<Signup>> {
		const saved = await this.saveWelcome(id, token, subject, text);
		if (!saved.ok) return saved;
		const signup = saved.value;
		if (!signup.contact_id) return fail(409, 'The enrollment has no contact in Rockstar Designs yet, so the email cannot be sent. Reload in a minute.');
		try {
			await ghl.emailOwnContact(this.env, signup.contact_id, subject, welcomeHtml(text, signup.lead_address ?? ''));
		} catch (error) {
			return fail(502, `Sending failed: ${message(error)}`);
		}
		const next: Signup = { ...signup, welcome: { subject, text, sent_at: new Date().toISOString(), sent_to: signup.main.email } };
		await this.save(next);
		return { ok: true, value: next };
	}

	/**
	 * Connects the new sub-account: keeps its token, then builds the calendar, reminders and staff tags, and points the
	 * lead address at the sub-account's lead webhook so held leads are delivered. Safe to run again; finished steps are
	 * skipped.
	 */
	async connectLocation(id: string, token: string, input: ConnectInput): Promise<DeskResult<Signup>> {
		const found = await this.checked(id, token);
		if (!found.ok) return found;
		let signup = found.value;
		if (!signup.location_id) return fail(409, 'Approve and create the sub-account first.');
		const locationToken = input.location_token || ((await this.ctx.storage.get<string>(LOCATION_TOKEN + id)) ?? '');
		if (!locationToken) return fail(400, "Paste the sub-account's Private Integration token.");
		const auth: place.LocationAuth = { token: locationToken, location_id: signup.location_id };
		try {
			await place.checkLocation(auth);
		} catch (error) {
			return fail(400, `That token does not work for ${signup.location_name ?? signup.dealership}: ${message(error)}`);
		}
		if (input.location_token) await this.ctx.storage.put(LOCATION_TOKEN + id, input.location_token);
		signup = await this.runSetup(signup, auth, input.webhook);
		return { ok: true, value: signup };
	}

	private async runSetup(start: Signup, auth: place.LocationAuth, webhook: string): Promise<Signup> {
		const setup: LocationSetup = { schedules: [], notifications: false, staff_tagged: [], lead_routing: false, ...start.setup, done: [], errors: [], ran_at: new Date().toISOString() };
		let signup: Signup = { ...start, setup };
		const step = async (what: string, run: () => Promise<void>): Promise<void> => {
			try {
				await run();
				setup.done.push(what);
			} catch (error) {
				setup.errors.push(`${what}: ${message(error)}`);
			}
		};
		const users = signup.users ?? [];
		const members = signup.staff_members ?? [];
		const dealerHours: WeekHours = signup.week_hours ?? {};
		const address = signup.address_raw;

		for (const u of users) {
			if (setup.staff_tagged.includes(u.email)) continue;
			const member = members.find(m => m.email === u.email);
			const [first = u.name, ...rest] = u.name.split(' ');
			await step(`Staff contact ${u.email} tagged ${place.STAFF_TAGS.join(', ')}`, async () => {
				await place.tagStaffContact(auth, { first: member?.first ?? first, last: member?.last ?? rest.join(' '), email: u.email, phone: member?.phone ?? '' });
				setup.staff_tagged.push(u.email);
			});
		}

		const reps = users.filter(u => u.receives_leads && u.id);
		if (!setup.calendar_id) {
			await step(`${place.CALENDAR_NAME} created with ${reps.length} rep(s)`, async () => {
				setup.calendar_id = await place.createCalendar(auth, { dealership: signup.location_name ?? signup.dealership, address, hours: dealerHours, user_ids: reps.map(u => u.id ?? '') });
			});
		}
		const calendarId = setup.calendar_id;
		if (calendarId) {
			for (const rep of reps) {
				const userId = rep.id ?? '';
				if (setup.schedules.includes(userId)) continue;
				const member = members.find(m => m.email === rep.email);
				const hours = withinHours(member?.hours ?? dealerHours, dealerHours);
				await step(`Working hours for ${rep.name}`, async () => {
					await place.createSchedule(auth, calendarId, userId, rep.name, signup.timezone || 'America/Chicago', hours);
					setup.schedules.push(userId);
				});
			}
			if (!setup.notifications) {
				await step('Reminders: email 24h + 2h, text 2h + 1h to customer, guests and rep', async () => {
					await place.createReminders(auth, calendarId, signup.location_name ?? signup.dealership, address);
					setup.notifications = true;
				});
			}
		}

		if (webhook && signup.lead_address) {
			await step(`Leads to ${signup.lead_address} now go to this sub-account`, async () => {
				const router = routerStub(this.env);
				const current = await router.dealerAddress(signup.lead_address ?? '');
				const saved = await router.saveDealer({
					address: signup.lead_address ?? '',
					name: signup.location_name ?? signup.dealership,
					location_id: signup.location_id ?? '',
					webhook,
					handler: 'cloudflare',
					crm_email: current?.crm_email ?? signup.crm_email,
					crm_vendor_code: current?.crm_vendor_code ?? '',
					summary_emails: current?.summary_emails ?? [],
					quiet_hours: current?.quiet_hours || 24,
					paused: current?.paused ?? false,
					first_touch_calendar_id: current?.first_touch_calendar_id ?? '',
					booking_url: current?.booking_url ?? ''
				});
				if (typeof saved === 'string') throw new Error(saved);
				setup.lead_routing = true;
				if (signup.contact_id) await ghl.setOwnFields(this.env, signup.contact_id, [{ id: RD_FIELDS.lead_webhook, field_value: webhook }]);
			});
		}
		return (await this.update(signup.id, current => ({ ...current, setup }))) ?? { ...signup, setup };
	}

	/**
	 * Orders the Deal Desk for a dealer whose sub-account already exists: the answers go on the signup, in a note on
	 * the client contact and in an email to Mat.
	 */
	async orderDealDesk(id: string, token: string, input: DealDeskInput): Promise<DeskResult<Signup>> {
		const found = await this.checked(id, token);
		if (!found.ok) return found;
		const product = PRODUCTS[found.value.product];
		if (!product) return fail(500, `Unknown product line ${found.value.product}`);
		const signup = await this.keepDealDesk(found.value, product, input);
		const desk = signup.deal_desk;
		if (!desk) return fail(500, 'The Deal Desk answers were not saved.');
		if (signup.contact_id) {
			try {
				await ghl.noteContact(this.env, signup.contact_id, deskNote(desk, product, signup));
			} catch (error) {
				console.error('onboard: Deal Desk note failed', error);
			}
		}
		try {
			const email = dealDeskEmail(signup, product, desk);
			await notifyMat(this.env, email.subject, email.html);
		} catch (error) {
			console.error('onboard: Deal Desk email failed', error);
		}
		return { ok: true, value: signup };
	}

	async poll(): Promise<PollSummary> {
		const summary: PollSummary = { checked_at: new Date().toISOString(), new_signups: [], errors: [] };
		const since = new Date(Date.now() - LOOK_BACK_DAYS * DAY_MS);
		for (const product of Object.values(PRODUCTS)) {
			try {
				for (const sub of await ghl.formSubmissions(this.env, product.dealer_form_id, since)) {
					if (await this.signup(sub.id)) continue;
					const signup = readSignup(product, sub, randomToken());
					await this.save(signup);
					summary.new_signups.push(`${product.label}: ${signup.dealership}`);
					await this.notify(signup, product);
				}
			} catch (error) {
				summary.errors.push(`${product.label}: ${message(error)}`);
			}
		}
		await this.ctx.storage.put(LAST_POLL, summary);
		if (summary.errors.length) console.error('onboard: check failed', summary.errors);
		return summary;
	}

	async lastPoll(): Promise<PollSummary | null> {
		return (await this.ctx.storage.get<PollSummary>(LAST_POLL)) ?? null;
	}

	async list(): Promise<Array<Pick<Signup, 'id' | 'product' | 'dealership' | 'submitted_at' | 'status' | 'location_id'> & { review_url: string }>> {
		const all = await this.ctx.storage.list<Signup>({ prefix: SIGNUP });
		return [...all.values()]
			.sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
			.map(s => ({ id: s.id, product: s.product, dealership: s.dealership, submitted_at: s.submitted_at, status: s.status, location_id: s.location_id, review_url: reviewUrl(this.env, s) }));
	}

	private async notify(signup: Signup, product: ProductForms): Promise<void> {
		try {
			const email = reviewEmail(signup, product.label, reviewUrl(this.env, signup));
			await notifyMat(this.env, email.subject, email.html);
			await this.update(signup.id, current => ({ ...current, notified: true }));
		} catch (error) {
			console.error('onboard: review email failed', error);
		}
	}

	/** Staff forms for this dealership, matched by dealership name, newest submission per email. */
	private async staff(signup: Signup, product: ProductForms): Promise<StaffMember[]> {
		const since = new Date(Date.parse(signup.submitted_at) - STAFF_BEFORE_DAYS * DAY_MS);
		const subs = await ghl.formSubmissions(this.env, product.staff_form_id, since);
		const key = nameKey(signup.dealership);
		const byEmail = new Map<string, StaffMember>();
		for (const sub of subs) {
			const member = readStaff(product, sub);
			if (nameKey(member.dealership) !== key || !member.email) continue;
			const known = byEmail.get(member.email);
			if (!known || known.submitted_at < member.submitted_at) byEmail.set(member.email, member);
		}
		return [...byEmail.values()].sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));
	}

	async review(id: string, token: string): Promise<DeskResult<ReviewData>> {
		const found = await this.checked(id, token);
		if (!found.ok) return found;
		const signup = found.value;
		const product = PRODUCTS[signup.product];
		if (!product) return fail(500, `Unknown product line ${signup.product}`);
		const warnings: string[] = [];
		const attempt = async <T>(what: string, fallback: T, run: () => Promise<T>): Promise<T> => {
			try {
				return await run();
			} catch (error) {
				warnings.push(`${what}: ${message(error)}`);
				return fallback;
			}
		};
		const agencyReady = ghl.agencyReady(this.env);
		const staff: StaffMember[] =
			signup.source === 'web'
				? (signup.staff_members ?? []).map(m => ({ ...m, submission_id: '', schedule: '', submitted_at: m.added_at }))
				: await attempt('Reading staff forms', [], () => this.staff(signup, product));
		const snapshots = agencyReady ? await attempt('Reading snapshots', [], () => ghl.snapshots(this.env)) : [];
		const key = nameKey(signup.dealership);
		const duplicates = agencyReady
			? (await attempt('Checking existing sub-accounts', [], () => ghl.locations(this.env))).filter(l => nameKey(l.name) === key && l.id !== signup.location_id)
			: [];
		if (!agencyReady) warnings.push('The agency token is not set on the Worker yet, so nothing can be created. See the setup steps.');
		return {
			ok: true,
			value: {
				signup,
				staff_link: signup.staff_key ? staffUrl(signup) : '',
				welcome: signup.welcome ?? welcomeDraft(signup, signup.staff_key ? staffUrl(signup) : ''),
				features: LOCATION_FEATURES,
				default_features: signup.features ?? defaultFeatures(),
				manual_features: MANUAL_FEATURES,
				access_summary: ACCESS_SUMMARY,
				location_connected: Boolean(await this.ctx.storage.get<string>(LOCATION_TOKEN + id)),
				product_label: product.label,
				product_vertical: product.vertical,
				default_subdomain: defaultSubdomain(signup.dealership),
				staff,
				snapshots,
				default_snapshot: (await this.ctx.storage.get<string>(SNAPSHOT_DEFAULT + product.key)) ?? '',
				duplicates,
				agency_ready: agencyReady,
				warnings
			}
		};
	}

	async dismiss(id: string, token: string): Promise<DeskResult<{ status: string }>> {
		const found = await this.checked(id, token);
		if (!found.ok) return found;
		if (found.value.status === 'created' || found.value.status === 'creating') return fail(409, 'This sub-account was already created.');
		await this.save({ ...found.value, status: 'dismissed' });
		return { ok: true, value: { status: 'dismissed' } };
	}

	/**
	 * Creates the sub-account from the snapshot, then a login for each person Mat kept on the list. Safe to press again
	 * after a failure: the sub-account and users made the first time are remembered and not made twice.
	 */
	async approve(id: string, token: string, input: ApproveInput): Promise<DeskResult<Signup>> {
		const found = await this.checked(id, token);
		if (!found.ok) return found;
		let signup = found.value;
		/** After approval, only logins not made yet are created (staff the dealer added later). */
		const adding = signup.status === 'created';
		if (adding && input.users.every(u => signup.users?.some(x => x.email === u.email && x.id))) return { ok: true, value: signup };
		if (signup.status === 'creating') return fail(409, 'This sub-account is being created right now. Reload in a minute.');
		const product = PRODUCTS[signup.product];
		if (!product) return fail(500, `Unknown product line ${signup.product}`);
		if (!ghl.agencyReady(this.env)) return fail(503, 'The agency token (GHL_AGENCY_TOKEN) is not set on the Worker yet.');
		if (!input.location.name) return fail(400, 'The sub-account needs a name.');
		if (!input.snapshot_id && !signup.location_id) return fail(400, 'Pick a snapshot.');

		if (!signup.location_id && !input.allow_duplicate) {
			const key = nameKey(input.location.name);
			const dupes = (await ghl.locations(this.env)).filter(l => nameKey(l.name) === key);
			if (dupes.length) return fail(409, `A sub-account named "${dupes[0]?.name}" already exists. Tick "Create it anyway" if this is a second store.`);
		}

		if (input.deal_desk) signup = await this.keepDealDesk(signup, product, input.deal_desk);
		signup = { ...signup, status: 'creating', last_error: undefined };
		await this.save(signup);
		try {
			if (!signup.location_id) {
				const locationId = await ghl.createLocation(this.env, {
					...input.location,
					snapshot_id: input.snapshot_id,
					prospect: { first: signup.main.first, last: signup.main.last, email: signup.main.email }
				});
				signup = { ...signup, location_id: locationId, location_name: input.location.name };
				await this.save(signup);
				await this.ctx.storage.put(SNAPSHOT_DEFAULT + product.key, input.snapshot_id);
			}
			const locationId = signup.location_id ?? '';
			const users: CreatedUser[] = [...(signup.users ?? [])];
			for (const user of input.users) {
				const done = users.find(u => u.email === user.email);
				if (done?.id) {
					users[users.indexOf(done)] = { ...done, receives_leads: user.receives_leads };
					continue;
				}
				const entry: CreatedUser = { email: user.email, name: `${user.first} ${user.last}`.trim(), role: user.role, receives_leads: user.receives_leads };
				try {
					entry.id = await ghl.createUser(this.env, locationId, user, accessFor(user.role));
				} catch (error) {
					entry.error = message(error);
				}
				if (done) users[users.indexOf(done)] = entry;
				else users.push(entry);
				signup = { ...signup, users };
				await this.save(signup);
			}
			signup = { ...signup, users };
			if (adding) {
				signup = { ...signup, status: 'created' };
				await this.save(signup);
				return { ok: true, value: signup };
			}
			if (input.features) {
				try {
					await ghl.setLocationFeatures(this.env, locationId, input.features);
					signup = { ...signup, features: input.features, features_error: undefined };
				} catch (error) {
					signup = { ...signup, features: input.features, features_error: message(error) };
				}
			}
			signup = { ...signup, status: 'created', approved_at: new Date().toISOString() };
			await this.save(signup);
		} catch (error) {
			signup = { ...signup, status: adding ? 'created' : 'failed', last_error: message(error) };
			await this.save(signup);
			return fail(502, signup.last_error ?? 'Creating the sub-account failed.');
		}
		await this.afterCreate(signup, product);
		return { ok: true, value: signup };
	}

	/** Tags and notes the client's contact in Rockstar Designs and emails Mat the summary. Failures here are logged only. */
	private async afterCreate(signup: Signup, product: ProductForms): Promise<void> {
		if (signup.lead_address && signup.location_id && !signup.setup?.lead_routing) {
			try {
				const router = routerStub(this.env);
				const current = await router.dealerAddress(signup.lead_address);
				if (current && !current.webhook) await router.saveDealer({ ...current, name: signup.location_name ?? current.name });
			} catch (error) {
				console.error('onboard: renaming the lead address dealer failed', error);
			}
		}
		const link = `${this.env.COACH_APP_URL}/v2/location/${signup.location_id}/dashboard`;
		if (signup.contact_id) {
			try {
				await ghl.tagContact(this.env, signup.contact_id, [product.created_tag]);
				const created = `SUB-ACCOUNT CREATED (${signup.approved_at})\n${signup.location_name}: ${link}\nUsers: ${(signup.users ?? []).map(u => `${u.name} <${u.email}> ${u.role}${u.error ? ' (FAILED)' : ''}`).join(', ') || 'none'}`;
				await ghl.noteContact(this.env, signup.contact_id, signup.deal_desk ? `${created}\n\n${deskNote(signup.deal_desk, product, signup)}` : created);
			} catch (error) {
				console.error('onboard: tagging the client contact failed', error);
			}
		}
		try {
			const email = approvedEmail(signup, product, link);
			await notifyMat(this.env, email.subject, email.html);
		} catch (error) {
			console.error('onboard: summary email failed', error);
		}
	}
}
