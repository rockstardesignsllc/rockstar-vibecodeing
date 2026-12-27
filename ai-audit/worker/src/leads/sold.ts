/**
 * Sales confirmed in a dealership's own CRM for leads we hold in HighLevel.
 *
 * Marking a deal Won in HighLevel starts the dealership's sold-customer messages, so a confirmed sale is recorded here
 * instead and nothing in the CRM changes. Entries hold ids and dates only; names are read live from HighLevel.
 */
export type RexContact = 'replied' | 'messaged' | 'none';

export interface Sale {
	opportunityId: string;
	/** Date the dealership's CRM shows it sold, YYYY-MM-DD. */
	soldOn: string;
	/** Whether the buyer answered Rex, only heard from Rex, or neither, before buying. */
	rex: RexContact;
	/** Set when the sale is under a household member rather than the person who sent the lead. */
	household?: boolean;
	/** Other help we can show was given for this buyer, such as an alert to the sales managers. */
	help?: string[];
}

const SALES: Record<string, Sale[]> = {
	// Jay Hodge Ford (eLead sold report through 2026-12-26)
	eQCzlstkp9v6T7fTS2oP: [
		{ opportunityId: '8L76co2OAqQTj6ghYpiP', soldOn: '2026-12-26', rex: 'none' },
		{ opportunityId: 'OsCgeYFiUYO7dU4V9Ih3', soldOn: '2026-12-23', rex: 'none' },
		{ opportunityId: 'E2uPrmyChcWZDTDA5och', soldOn: '2026-12-22', rex: 'messaged', household: true, help: ['New lead and no-reply alerts sent to the managers'] },
		{ opportunityId: 'vWIfJ5GXcdwU2Q7dBFRy', soldOn: '2026-12-15', rex: 'none', household: true },
		{ opportunityId: 'HLcLSUHRIRwV3SEbRxaM', soldOn: '2026-12-15', rex: 'none' }
	]
};

export const confirmedSales = (locationId: string): Sale[] => SALES[locationId] ?? [];
