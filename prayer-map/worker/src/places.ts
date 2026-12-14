import data from './places.json';
import zipData from './zips.json';
import type { PlaceKind } from './types';

/** [name, x, y] */
type CountyRow = [string, number, number];
/** [name, county, x, y] */
type CityRow = [string, string, number, number];

interface StatePlaces {
	name: string;
	x: number;
	y: number;
	counties: CountyRow[];
	cities: CityRow[];
}

const PLACES = data as unknown as Record<string, StatePlaces>;
/** ZIP code: [state, city, x, y] */
const ZIPS = zipData as unknown as Record<string, [string, string, number, number]>;

export interface ResolvedPlace {
	place: string;
	label: string;
	x: number;
	y: number;
}

export const isState = (abbr: string): boolean => Object.hasOwn(PLACES, abbr);

export const stateName = (abbr: string): string => PLACES[abbr]?.name ?? abbr;

/** What a county is called in each state. */
function countyWord(state: string): string {
	if (state === 'LA') return 'Parish';
	if (state === 'AK') return 'Borough';
	return 'County';
}

/** Finds a state, county or city on the map. Names must match the lists the form offers. */
export function resolvePlace(kind: PlaceKind, state: string, name: string): ResolvedPlace | null {
	const places = PLACES[state];
	if (!places) return null;
	if (kind === 'state') return { place: '', label: places.name, x: places.x, y: places.y };
	if (kind === 'community') {
		const zip = resolveZip(name);
		return zip && zip.state === state ? zip : null;
	}
	if (kind === 'county') {
		const county = places.counties.find((row) => row[0] === name);
		return county ? { place: county[0], label: `${county[0]} ${countyWord(state)}, ${state}`, x: county[1], y: county[2] } : null;
	}
	const city = places.cities.find((row) => row[0] === name);
	return city ? { place: city[0], label: `${city[0]}, ${state}`, x: city[2], y: city[3] } : null;
}

/** A 5 digit ZIP code as a community pin: its town, state and map position. */
export function resolveZip(zip: string): (ResolvedPlace & { state: string; city: string }) | null {
	const row = /^\d{5}$/.test(zip) ? ZIPS[zip] : undefined;
	if (!row) return null;
	const [state, city, x, y] = row;
	return { state, city, place: zip, label: `${city}, ${state} ${zip}`, x, y };
}

/** The county and city lists the form shows for one state. */
export function placeLists(state: string): { counties: string[]; cities: Array<{ name: string; county: string }> } | null {
	const places = PLACES[state];
	if (!places) return null;
	return {
		counties: places.counties.map((row) => row[0]),
		cities: places.cities.map((row) => ({ name: row[0], county: row[1] }))
	};
}
