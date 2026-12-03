import type { DealerLook } from './report';

/** The plate colour and counting method for each dealership with the lead source widget. */
const LOOKS: Record<string, DealerLook> = {
	// Wildcat Used Cars
	'6205zrhddscNmdtODZ0P': { brand: '#1546c9', mode: 'opportunities', pipeline: /^leads$/i },
	// Redemption Auto Sales
	gocUhUIqlLQsGwJwv5Vq: { brand: '#123a5c', mode: 'opportunities', pipeline: /^leads$/i },
	// Jay Hodge Ford
	eQCzlstkp9v6T7fTS2oP: { brand: '#003478', mode: 'opportunities' },
	// Coastal Auto Group: Facebook leads don't get pipeline deals and no deal moves past the first stage yet.
	'3kNWnIl2MfSAG7BV7a8W': {
		brand: '#0a6a86',
		mode: 'contacts',
		flag: '<b>No sales are being marked Won yet,</b> so this counts new leads only. Every pipeline deal is still in the first stage.'
	},
	// McCloskey Motors: no pipeline deals since 2026-03-06.
	XHhqB7GSFISKbtGKnou9: {
		brand: '#1b4aa0',
		mode: 'contacts',
		flag: '<b>Leads aren’t going into the pipeline yet,</b> so this counts new leads only. List uploads are left out.'
	}
};

const DEFAULT_LOOK: DealerLook = { brand: '#d70015', mode: 'opportunities' };

export const dealerLook = (locationId: string): DealerLook => LOOKS[locationId] ?? DEFAULT_LOOK;
