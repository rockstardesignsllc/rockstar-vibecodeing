import { holdReason } from './moderation';
import { emailFormatProblem, usPhone } from './contact';
import { isState, resolvePlace, resolveZip } from './places';
import { DURATIONS, FOCUS_OPTIONS, PLACE_KINDS, isLadiesNight, isRetiredFocus, type Duration, type Focus, type NewPin, type PlaceKind } from './types';

export class InvalidSignup extends Error {
	constructor(readonly field: string, message: string) {
		super(message);
		this.name = 'InvalidSignup';
	}
}

const text = (body: Record<string, unknown>, key: string, max: number): string => {
	const value = body[key];
	return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
};

const isKind = (value: string): value is PlaceKind => (PLACE_KINDS as readonly string[]).includes(value);
const isFocus = (value: unknown): value is Focus => typeof value === 'string' && (FOCUS_OPTIONS as readonly string[]).includes(value);
const isDuration = (value: unknown): value is Duration => typeof value === 'number' && (DURATIONS as readonly number[]).includes(value);

/** Checks a signup from the public form and turns it into a pin. Throws InvalidSignup with a message the form can show. */
export function parseSignup(body: Record<string, unknown>): NewPin {
	const firstName = text(body, 'firstName', 40);
	const lastName = text(body, 'lastName', 40);
	const email = text(body, 'email', 120).toLowerCase();
	const phoneDigits = text(body, 'phone', 30).replace(/\D/g, '');
	const now = Date.now();
	const focus = Array.isArray(body.focus) ? [...new Set(body.focus.filter(isFocus))].filter((item) => !isRetiredFocus(item, now)) : [];
	const ladies = isLadiesNight(focus);
	const kind = ladies ? 'community' : text(body, 'kind', 10);
	const placeName = text(body, 'place', 80);
	const zip = kind === 'community' ? resolveZip(placeName) : null;
	const state = zip ? zip.state : text(body, 'state', 2).toUpperCase();

	if (!firstName) throw new InvalidSignup('firstName', 'Please add your first name.');
	if (!lastName) throw new InvalidSignup('lastName', 'Please add your last name.');
	const emailProblem = emailFormatProblem(email);
	if (emailProblem) throw new InvalidSignup('email', emailProblem);
	const phone = usPhone(phoneDigits);
	if (!phone) throw new InvalidSignup('phone', 'Please add a real 10 digit US phone number.');
	if (!isKind(kind)) throw new InvalidSignup('kind', 'Pick a community, city, county or state.');
	if (kind === 'community' && !zip) {
		throw new InvalidSignup('place', ladies ? 'Please add the ZIP code you want to pray over for Ladies Prayer Night.' : "We couldn't find that ZIP code. Please check it.");
	}
	if (!isState(state)) throw new InvalidSignup('state', 'Pick a state.');
	const place = resolvePlace(kind, state, placeName);
	if (!place) throw new InvalidSignup('place', kind === 'county' ? 'Pick a county from the list.' : 'Pick a city from the list.');

	if (focus.length === 0) throw new InvalidSignup('focus', "Pick what you're praying for.");
	const days = ladies ? 1 : body.days;
	if (!isDuration(days)) throw new InvalidSignup('days', 'Pick 1 day, 1 week or 1 month.');

	const heldReason = holdReason(firstName, lastName, `${firstName} ${lastName}`, email.split('@')[0] ?? '');
	return {
		firstName,
		lastName,
		email,
		phone,
		kind,
		state,
		place: place.place,
		label: place.label,
		x: place.x,
		y: place.y,
		focus,
		days,
		reminders: !ladies && body.reminders === true,
		status: heldReason ? 'held' : 'live',
		heldReason
	};
}
