/**
 * Fills a lead's blank vehicle fields from its VIN with NHTSA's free vPIC decoder, so a lead that carries a VIN but no
 * year, make or model still names the vehicle in the opener text, the drips and the CRM update. Only blank fields are
 * filled; what the provider sent always wins. A decode that fails or times out leaves the lead as it was.
 */
import type { AdfLead, AdfVehicle } from './types';

const VPIC_URL = 'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/';
const TIMEOUT_MS = 4_000;
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;

interface VpicResult {
	ModelYear?: string;
	Make?: string;
	Model?: string;
	Trim?: string;
	ErrorCode?: string;
}

interface VpicResponse {
	Results?: VpicResult[];
}

export interface DecodedVin {
	year: string;
	make: string;
	model: string;
	trim: string;
}

/** Makes written in capitals by their makers; vPIC answers every make in capitals ("FORD"). */
const CAPITAL_MAKES = new Set(['BMW', 'GMC', 'MINI', 'AM GENERAL', 'SRT']);

const makeCase = (make: string): string =>
	CAPITAL_MAKES.has(make.toUpperCase()) ? make.toUpperCase() : make.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_m, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);

/**
 * Decodes one VIN. Null when the VIN is not 17 valid characters, the request fails, or vPIC finds no make and model.
 * ErrorCode "0" is a clean decode; other codes (a bad check digit, for example) can still carry a usable make and model.
 */
export async function decodeVin(vin: string): Promise<DecodedVin | null> {
	const clean = vin.trim().toUpperCase();
	if (!VIN_PATTERN.test(clean)) return null;
	try {
		const response = await fetch(`${VPIC_URL}${clean}?format=json`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
		if (!response.ok) return null;
		const result = ((await response.json()) as VpicResponse).Results?.[0];
		const make = result?.Make?.trim() ?? '';
		const model = result?.Model?.trim() ?? '';
		if (!make || !model) return null;
		return { year: result?.ModelYear?.trim() ?? '', make: makeCase(make), model, trim: result?.Trim?.trim() ?? '' };
	} catch {
		return null;
	}
}

const needsDecode = (v: AdfVehicle | null): v is AdfVehicle => Boolean(v && v.vin.trim() && (!v.year.trim() || !v.make.trim() || !v.model.trim()));

async function fillVehicle(v: AdfVehicle, label: string, notes: string[]): Promise<AdfVehicle> {
	const decoded = await decodeVin(v.vin);
	if (!decoded) return v;
	const filled = {
		year: v.year.trim() || decoded.year,
		make: v.make.trim() || decoded.make,
		model: v.model.trim() || decoded.model,
		trim: v.trim.trim() || decoded.trim
	};
	const changed = (['year', 'make', 'model', 'trim'] as const).filter(k => filled[k] !== v[k]);
	if (!changed.length) return v;
	notes.push(`vin decode: ${label} ${changed.join(', ')} filled from NHTSA (${[filled.year, filled.make, filled.model, filled.trim].filter(Boolean).join(' ')})`);
	return { ...v, ...filled };
}

/** The lead with blank vehicle and trade fields filled from their VINs, and a line in `extras` for each fill. */
export async function fillFromVins(lead: AdfLead): Promise<AdfLead> {
	if (!needsDecode(lead.vehicle) && !needsDecode(lead.trade)) return lead;
	const notes: string[] = [];
	const [vehicle, trade] = await Promise.all([
		needsDecode(lead.vehicle) ? fillVehicle(lead.vehicle, 'vehicle', notes) : lead.vehicle,
		needsDecode(lead.trade) ? fillVehicle(lead.trade, 'trade', notes) : lead.trade
	]);
	return notes.length ? { ...lead, vehicle, trade, extras: [...lead.extras, ...notes] } : lead;
}
