/**
 * The JSON posted to a dealer's HighLevel intake webhook.
 *
 * The `adf.leadInfo`, `adf.contact`, `adf.interestVehicle` and `adf.sellVehicle` keys, and their single-space blanks
 * (except interest vehicle year/make/model/trim, sent empty), match what the AWS parser sent, so every dealer's existing intake workflow (source branches, field mapping, "is
 * empty" checks) keeps working unchanged when its address moves here. Everything new sits in extra keys.
 * Wildcat (`6205zrhddscNmdtODZ0P`) sends trimmed empty `adf.sellVehicle` fields instead of a single space.
 */
import { legacySource } from './sources';
import type { AdfLead, AdfVehicle } from './types';

/** Wildcat Used Cars. Its intake workflow treats a single-space trade make/model as a selling lead. */
export const WILDCAT_LOCATION_ID = '6205zrhddscNmdtODZ0P';

/** The AWS parser sent a single space for every missing value; workflows were built around that. */
const legacy = (value: string): string => value || ' ';

/**
 * Interest vehicle year, make and model go out truly empty when the lead has none. A single space here made HighLevel's
 * "Lead Make is not empty" checks pass, so openers read "Got your request on the    ." (Overfuel calculator leads etc.).
 */
const vehicleWord = (value: string): string => value.trim();

/** Model, or the word "vehicle" when the lead names none, for templates like "Are you still interested in the {{model}}?". */
const modelOrVehicle = (value: string): string => value.trim() || 'vehicle';

/** Missing trade fields go out trimmed and empty, so HighLevel "is not empty" checks stay false. */
const tradeBlank = (value: string): string => (value || '').trim();

const emptyVehicle: AdfVehicle = {
	interest: '', status: '', year: '', make: '', model: '', trim: '', vin: '', stock: '', odometer: '', odometer_units: '', price: '', color: '', comments: ''
};

/** `opener` is the AI line for no-vehicle openers (see `openerLine`), empty when the lead names a vehicle. */
export function webhookPayload(lead: AdfLead, from: string, opener = '', locationId = ''): object {
	const v = lead.vehicle ?? emptyVehicle;
	const t = lead.trade ?? emptyVehicle;
	const sellBlank = locationId === WILDCAT_LOCATION_ID ? tradeBlank : legacy;
	return {
		adf: {
			leadInfo: {
				source: legacySource(from),
				emailFrom: legacy(lead.email),
				provider: lead.provider,
				leadId: lead.lead_id,
				requestDate: lead.request_date
			},
			contact: {
				firstName: lead.first_name,
				lastName: lead.last_name,
				comments: legacy(lead.comments),
				email: legacy(lead.email),
				phone: legacy(lead.phone),
				otherPhones: lead.phones.slice(1).join(', '),
				street: lead.street,
				city: lead.city,
				state: lead.state,
				zip: lead.zip,
				timeframe: lead.timeframe,
				extraDetails: lead.extras.join('\n'),
				opener
			},
			interestVehicle: {
				make: vehicleWord(v.make),
				model: vehicleWord(v.model),
				modelOrVehicle: modelOrVehicle(v.model),
				year: vehicleWord(v.year),
				odometer: legacy(v.odometer),
				trim: vehicleWord(v.trim),
				price: legacy(v.price),
				vin: legacy(v.vin),
				stock: legacy(v.stock),
				status: v.status,
				color: v.color
			},
			sellVehicle: {
				make: sellBlank(t.make),
				model: sellBlank(t.model),
				year: sellBlank(t.year),
				odometer: sellBlank(t.odometer),
				trim: sellBlank(t.trim),
				vin: sellBlank(t.vin),
				comments: sellBlank(t.comments)
			}
		}
	};
}
