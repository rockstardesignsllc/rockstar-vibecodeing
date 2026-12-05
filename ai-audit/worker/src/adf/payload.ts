/**
 * The JSON posted to a dealer's HighLevel intake webhook.
 *
 * The `adf.leadInfo`, `adf.contact`, `adf.interestVehicle` and `adf.sellVehicle` keys, and their single-space blanks,
 * match what the AWS parser sent, so every dealer's existing intake workflow (source branches, field mapping, "is
 * empty" checks) keeps working unchanged when its address moves here. Everything new sits in extra keys.
 */
import { legacySource } from './sources';
import type { AdfLead, AdfVehicle } from './types';

/** The AWS parser sent a single space for every missing value; workflows were built around that. */
const legacy = (value: string): string => value || ' ';

const emptyVehicle: AdfVehicle = {
	interest: '', status: '', year: '', make: '', model: '', trim: '', vin: '', stock: '', odometer: '', odometer_units: '', price: '', color: '', comments: ''
};

export function webhookPayload(lead: AdfLead, from: string): object {
	const v = lead.vehicle ?? emptyVehicle;
	const t = lead.trade ?? emptyVehicle;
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
				extraDetails: lead.extras.join('\n')
			},
			interestVehicle: {
				make: legacy(v.make),
				model: legacy(v.model),
				year: legacy(v.year),
				odometer: legacy(v.odometer),
				trim: legacy(v.trim),
				price: legacy(v.price),
				vin: legacy(v.vin),
				stock: legacy(v.stock),
				status: v.status,
				color: v.color
			},
			sellVehicle: {
				make: legacy(t.make),
				model: legacy(t.model),
				year: legacy(t.year),
				odometer: legacy(t.odometer),
				trim: legacy(t.trim),
				vin: legacy(t.vin),
				comments: legacy(t.comments)
			}
		}
	};
}
