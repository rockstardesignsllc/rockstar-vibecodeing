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
	/**
	 * Managers who get the AI summary by email once a conversation is complete, for dealers whose CRM should not take
	 * ADF updates. Empty = no summary email.
	 */
	summary_emails: string[];
	/** Hours without a lead before Mat gets one "gone quiet" email. 0 turns the check off. */
	quiet_hours: number;
	/** A paused address takes no leads: they are logged as skipped and neither parsed here nor relayed to AWS. */
	paused: boolean;
	/** The HighLevel calendar the first-touch email and text offer two open times from. Empty = no first touch. */
	first_touch_calendar_id: string;
	/** The public booking link the first-touch email carries, e.g. https://link.rockstarcrm.app/widget/booking/<id>. */
	booking_url: string;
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

/** `relayed` = handed to the old AWS intake, which posts it to HighLevel itself. */
export type LeadStatus = 'forwarded' | 'pending' | 'failed' | 'skipped' | 'relayed';

export const LEAD_STATUSES: readonly LeadStatus[] = ['forwarded', 'relayed', 'pending', 'failed', 'skipped'];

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

export interface LeadQuery {
	/** Empty = every address. */
	address: string;
	/** Empty = every status. */
	status: LeadStatus | '';
	/** Epoch ms, inclusive. */
	from: number;
	/** Epoch ms, exclusive. */
	to: number;
	/** Matched against the customer, provider, sender and subject. */
	search: string;
	offset: number;
	limit: number;
}

export interface LeadPage {
	leads: LeadLogRow[];
	total: number;
}

export interface LeadDetail extends LeadLogRow {
	lead: AdfLead | null;
	/** The JSON posted to HighLevel, or `{}` when nothing was posted from here. */
	payload: object;
	/** The ADF document as it arrived, when one was found. */
	xml: string;
	/** The lead email as it arrived, or null for a lead logged before emails were kept. */
	email: StoredEmail | null;
}

/** A lead email as kept in the log, each part cut to a size that keeps the log small. */
export interface StoredEmail {
	from: string;
	subject: string;
	text: string;
	html: string;
	attachments: string[];
}

export type CrmSendStatus = 'sent' | 'failed';

export interface CrmSendRow {
	at: string;
	location_id: string;
	contact_id: string;
	address: string;
	customer: string;
	sequence: number;
	status: CrmSendStatus;
	detail: string;
}

export type StatusCounts = Record<LeadStatus, number>;

export interface DealerStats {
	address: string;
	/** The dealer's name, or empty for an address no dealer owns. */
	name: string;
	counts: StatusCounts;
	total: number;
}

export interface LeadStats {
	from: string;
	to: string;
	totals: StatusCounts;
	total: number;
	by_dealer: DealerStats[];
	by_provider: Array<{ provider: string; total: number }>;
	/** One entry per UTC day in the range that had leads. */
	by_day: Array<{ day: string; counts: StatusCounts }>;
	skipped_reasons: Array<{ reason: string; total: number }>;
	crm: { sent: number; failed: number };
}

export interface QuietDealer {
	address: string;
	name: string;
	/** ISO time of the newest lead, or empty when the address has never had one here. */
	last_lead: string;
	hours: number;
	quiet_hours: number;
}

export interface UnknownAddress {
	address: string;
	total: number;
	last_lead: string;
}

export interface WatchList {
	quiet: QuietDealer[];
	failed: LeadLogRow[];
	pending: LeadLogRow[];
	unknown: UnknownAddress[];
	paused: AdfDealer[];
	crm_sends: CrmSendRow[];
	/** Addresses whose lead emails are dropped without logging, e.g. a former client's. */
	ignored: string[];
	/** ISO time of the newest lead per address. */
	last_lead: Record<string, string>;
}
