/** Who processes a dealer address's leads: this Worker, or the old AWS system the SendGrid post is relayed to. */
export type AdfHandler = 'cloudflare' | 'aws';

export interface AdfDealer {
	/** The address providers send to, lowercase, e.g. mccloskey@leads.rockstarcrm.app. */
	address: string;
	name: string;
	location_id: string;
	/** The dealer's HighLevel inbound webhook that its "ADF/XML Leads (intake)" workflow listens on. */
	webhook: string;
	handler: AdfHandler;
	/** The dealer's own CRM ADF intake address. Empty = no CRM outbound. */
	crm_email: string;
	/** Optional dealer or vendor code the CRM uses to route the lead. */
	crm_vendor_code: string;
	/** Hours without a lead before Mat gets one "gone quiet" email. 0 turns the check off. */
	quiet_hours: number;
}

export interface AdfVehicle {
	interest: string;
	status: string;
	year: string;
	make: string;
	model: string;
	trim: string;
	vin: string;
	stock: string;
	odometer: string;
	odometer_units: string;
	price: string;
	color: string;
	comments: string;
}

export interface AdfLead {
	request_date: string;
	lead_id: string;
	/** Clean provider name, e.g. "CarGurus". */
	provider: string;
	first_name: string;
	last_name: string;
	email: string;
	phone: string;
	phones: string[];
	street: string;
	city: string;
	state: string;
	zip: string;
	comments: string;
	timeframe: string;
	vehicle: AdfVehicle | null;
	trade: AdfVehicle | null;
	/** ADF fields this parser has no slot for, as "path: value" lines, so nothing a provider sends is lost. */
	extras: string[];
}

/** A lead email, whichever way it arrived (SendGrid Inbound Parse post or Cloudflare Email Routing). */
export interface InboundEmail {
	to: string[];
	/** The From header as received, e.g. `CarGurus <leads@messages.cargurus.com>`. */
	from: string;
	subject: string;
	text: string;
	html: string;
	attachments: string[];
}

export type LeadStatus = 'forwarded' | 'pending' | 'failed' | 'skipped';

export interface LeadLogRow {
	id: string;
	received_at: string;
	address: string;
	sender: string;
	subject: string;
	status: LeadStatus;
	reason: string;
	customer: string;
	provider: string;
	attempts: number;
}
