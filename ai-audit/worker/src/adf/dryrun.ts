/**
 * The dashboard's "Test a lead": runs an ADF document or a plain-text lead email through the same reading, skip rules and payload building a
 * real lead gets, and shows what HighLevel and the dealer's CRM would receive. Nothing is logged, posted or emailed.
 */
import { buildAdf, type CrmLead } from './build';
import { parseAdf } from './parse';
import { webhookPayload } from './payload';
import { customerOf, skipReason } from './rules';
import { providerName } from './sources';
import { parseTextLead } from './text';
import type { AdfDealer, AdfLead } from './types';

const DEFAULT_TIME_ZONE = 'America/Denver';
const TEST_CONTACT_ID = 'TESTCONTACT';

/** A typical third-party lead (vehicle of interest plus trade), used when the dashboard sends no ADF of its own. */
export const SAMPLE_ADF = `<?xml version="1.0" encoding="UTF-8"?>
<?ADF VERSION "1.0"?>
<adf>
  <prospect status="new">
    <id sequence="1" source="CarGurus">TEST-123456</id>
    <requestdate>2026-12-05T10:15:00-06:00</requestdate>
    <vehicle interest="buy" status="used">
      <year>2021</year>
      <make>Ford</make>
      <model>F-150</model>
      <trim>XLT</trim>
      <vin>1FTFW1E50MFA00000</vin>
      <stock>A1234</stock>
      <odometer units="mi">38250</odometer>
      <price type="asking">36995</price>
    </vehicle>
    <vehicle interest="trade-in" status="used">
      <year>2016</year>
      <make>Chevrolet</make>
      <model>Silverado 1500</model>
      <odometer units="mi">112000</odometer>
    </vehicle>
    <customer>
      <contact>
        <name part="first">Test</name>
        <name part="last">Customer</name>
        <email>test.customer@example.com</email>
        <phone type="voice" time="day">555-555-0123</phone>
        <address>
          <city>Colorado Springs</city>
          <regioncode>CO</regioncode>
          <postalcode>80918</postalcode>
        </address>
      </contact>
      <comments>Is this truck still available? I'd like to come see it Saturday.</comments>
    </customer>
    <vendor>
      <vendorname>Test Dealer</vendorname>
    </vendor>
    <provider>
      <name part="full">CarGurus</name>
    </provider>
  </prospect>
</adf>`;

export const SAMPLE_FROM = 'CarGurus <leads@messages.cargurus.com>';

export interface DryRunInput {
	/** The ADF document found in what was pasted, or null to read it as a plain-text lead email. */
	xml: string | null;
	text: string;
	from: string;
	subject: string;
	dealer: AdfDealer | null;
}

export interface DryRunResult {
	/** How the lead was read: from ADF, or from a plain-text lead email. */
	format: 'ADF' | 'plain text';
	/** Empty when the lead would be delivered. */
	skipped: string;
	customer: string;
	provider: string;
	lead: AdfLead;
	/** Where the lead would go: the dealer's webhook, or the old AWS intake. */
	route: string;
	/** The JSON this Worker would post to the dealer's HighLevel webhook. */
	payload: object;
	/** The ADF the dealer's CRM would get on the first send (the AI summary is written from the real conversation at send time). */
	crm_adf: string;
}

function routeOf(dealer: AdfDealer | null): string {
	if (!dealer) return 'No dealer owns this address, so it would be relayed to the old AWS intake.';
	if (dealer.paused) return `${dealer.name} is paused, so this lead would be skipped.`;
	if (dealer.handler === 'aws') return `${dealer.name} is on the old AWS intake, so it would be relayed there (the payload below is what it gets once switched to Cloudflare).`;
	return `Posted to ${dealer.name}'s HighLevel webhook.`;
}

/** Throws when no lead can be read, with the same message a real lead's log row would show. */
export function dryRun(input: DryRunInput): DryRunResult {
	const lead = input.xml ? parseAdf(input.xml) : parseTextLead(input.text, input.subject);
	if (!lead) throw new Error('it has no ADF, and no customer name with a phone or email');
	const dealer = input.dealer;
	const crmLead: CrmLead = {
		contact_id: TEST_CONTACT_ID,
		sequence: 1,
		request_date: new Date(),
		first_name: lead.first_name,
		last_name: lead.last_name,
		email: lead.email,
		phone: lead.phone,
		street: lead.street,
		city: lead.city,
		state: lead.state,
		zip: lead.zip,
		vehicle: lead.vehicle,
		trade: lead.trade,
		lead_source: providerName(lead.provider, input.from),
		dealer_name: dealer?.name ?? 'Dealer',
		vendor_code: dealer?.crm_vendor_code ?? '',
		comments: ['AI Summary: written from the customer\'s conversation when the real send happens.', lead.comments ? `Original lead comments: ${lead.comments}` : '']
			.filter(Boolean)
			.join('\n\n')
	};
	return {
		format: input.xml ? 'ADF' : 'plain text',
		skipped: skipReason(input.xml ?? input.text, input.subject),
		customer: customerOf(lead),
		provider: providerName(lead.provider, input.from),
		lead,
		route: routeOf(dealer),
		payload: webhookPayload(lead, input.from, '', dealer?.location_id),
		crm_adf: buildAdf(crmLead, DEFAULT_TIME_ZONE)
	};
}
