/** Sender domain fragments to the provider name dealers see in HighLevel. First match wins, so longer fragments go first. */
const PROVIDERS: Array<[string, string]> = [
	['cargurus', 'CarGurus'],
	['autotrader', 'AutoTrader'],
	['cars.com', 'Cars.com'],
	['carfax', 'CarFax'],
	['autolist', 'Autolist'],
	['truecar', 'TrueCar'],
	['edmunds', 'Edmunds'],
	['kbb', 'KBB'],
	['bumper', 'Bumper'],
	['dealerconnection', 'DealerConnection'],
	['forddirect', 'Ford Direct'],
	['dealercarsearch', 'Dealer Website'],
	['dealeromg', 'DealerOMG'],
	['notifyleads', 'DealerOMG'],
	['taxrefundservices', 'Tax Max'],
	['capitalone', 'CapOne'],
	['facebook', 'Facebook'],
	['localshift', 'Facebook Marketplace'],
	['carsforsale', 'CarsForSale'],
	['craigslist', 'Craigslist'],
	['offerup', 'OfferUp'],
	['marketplace', 'Facebook Marketplace']
];

/** The part of a From header after the @, exactly as the AWS parser produced it (`messages.cargurus.com>`). */
export const legacySource = (from: string): string => from.split('@').pop() ?? '';

/** A clean provider name from the ADF provider block, else the sender's domain. */
export function providerName(adfProvider: string, from: string): string {
	const haystack = `${adfProvider} ${from}`.toLowerCase();
	for (const [fragment, name] of PROVIDERS) if (haystack.includes(fragment)) return name;
	if (adfProvider.trim()) return adfProvider.trim();
	const domain = legacySource(from).replace(/[>\s]/g, '');
	return domain || 'Unknown';
}
