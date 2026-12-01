import { DurableObject } from 'cloudflare:workers';
import { sameText } from '../admin';
import { notifyMat } from '../coachdemo';
import type { Env } from '../types';
import * as ghl from './agency';
import { dealDeskLines, defaultSubdomain, type DealDeskInput, type DealDeskRequest, type Logo } from './dealdesk';
import { approvedEmail, dealDeskEmail, reviewEmail } from './emails';
import { ADMIN_TITLES, PRODUCTS, type ProductForms } from './products';
import { nameKey, readSignup, readStaff, type CreatedUser, type Signup, type StaffMember } from './signup';

const SIGNUP = 'signup:';
const SNAPSHOT_DEFAULT = 'snapshot:';
const LOGO = 'logo:';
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
		const hasLogo = Boolean(logo) || Boolean(signup.deal_desk?.logo_url);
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
			await this.save({ ...signup, notified: true });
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
		const staff = await attempt('Reading staff forms', [], () => this.staff(signup, product));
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
		if (signup.status === 'created') return { ok: true, value: signup };
		if (signup.status === 'creating') return fail(409, 'This sub-account is being created right now. Reload in a minute.');
		const product = PRODUCTS[signup.product];
		if (!product) return fail(500, `Unknown product line ${signup.product}`);
		if (!ghl.agencyReady(this.env)) return fail(503, 'The agency token (GHL_AGENCY_TOKEN) is not set on the Worker yet.');
		if (!input.location.name) return fail(400, 'The sub-account needs a name.');
		if (!input.snapshot_id) return fail(400, 'Pick a snapshot.');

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
				if (done?.id) continue;
				const entry: CreatedUser = { email: user.email, name: `${user.first} ${user.last}`.trim(), role: user.role };
				try {
					entry.id = await ghl.createUser(this.env, locationId, user);
				} catch (error) {
					entry.error = message(error);
				}
				if (done) users[users.indexOf(done)] = entry;
				else users.push(entry);
				signup = { ...signup, users };
				await this.save(signup);
			}
			signup = { ...signup, status: 'created', approved_at: new Date().toISOString() };
			await this.save(signup);
		} catch (error) {
			signup = { ...signup, status: 'failed', last_error: message(error) };
			await this.save(signup);
			return fail(502, signup.last_error ?? 'Creating the sub-account failed.');
		}
		await this.afterCreate(signup, product);
		return { ok: true, value: signup };
	}

	/** Tags and notes the client's contact in Rockstar Designs and emails Mat the summary. Failures here are logged only. */
	private async afterCreate(signup: Signup, product: ProductForms): Promise<void> {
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
