/**
 * The AI summary email a dealer's managers get once a conversation is complete, for dealers whose CRM should not take
 * ADF updates (eLead files every ADF as a new lead). It carries the same summary the contact's AI Summary field holds,
 * the customer's details, the original lead and the latest messages, with a button to the contact in HighLevel.
 */
import { escape } from '../onboard/emails';
import type { AdfLead } from './types';

/** The white-label HighLevel app the dealers sign in to. */
const APP_URL = 'https://app.rockstarcrm.app';

export interface SummaryEmailInput {
	dealer_name: string;
	location_id: string;
	contact_id: string;
	customer: string;
	phone: string;
	email: string;
	lead_source: string;
	lead: AdfLead | null;
	summary: string;
	/** Transcript lines, oldest first, already cut to the latest few. */
	recent: string[];
	/** When the summary was written, in the dealer's time zone. */
	when: string;
}

export interface SummaryEmail {
	subject: string;
	html: string;
	text: string;
}

export const contactUrl = (locationId: string, contactId: string): string => `${APP_URL}/v2/location/${locationId}/contacts/detail/${contactId}`;

function vehicleText(lead: AdfLead | null): string {
	const v = lead?.vehicle;
	return v ? [v.status, v.year, v.make, v.model, v.trim, v.stock && `stock ${v.stock}`].filter(Boolean).join(' ') : '';
}

function tradeText(lead: AdfLead | null): string {
	const t = lead?.trade;
	return t ? [t.year, t.make, t.model, t.trim, t.odometer && `${t.odometer} ${t.odometer_units || 'miles'}`].filter(Boolean).join(' ') : '';
}

export function summaryEmail(input: SummaryEmailInput): SummaryEmail {
	const url = contactUrl(input.location_id, input.contact_id);
	const summary = input.summary || 'The customer has not replied yet.';
	const details: Array<[string, string]> = [
		['Customer', input.customer],
		['Phone', input.phone],
		['Email', input.email],
		['Lead source', input.lead_source],
		['Vehicle of interest', vehicleText(input.lead)],
		['Trade-in', tradeText(input.lead)]
	].filter((row): row is [string, string] => Boolean(row[1]));
	const subject = `AI summary: ${input.customer} (${input.dealer_name})`;
	const rows = details
		.map(([label, value]) => `<tr><td style="padding:2px 12px 2px 0;color:#555;white-space:nowrap">${escape(label)}</td><td style="padding:2px 0">${escape(value)}</td></tr>`)
		.join('');
	const messages = input.recent.map(line => `<p style="margin:0 0 6px">${escape(line)}</p>`).join('');
	const html = `<div style="font-family:Verdana,Geneva,sans-serif;font-size:15px;line-height:1.5;color:#111">
<p style="margin:0 0 12px"><strong>Rockstar AI conversation summary</strong><br><span style="color:#555;font-size:13px">${escape(input.dealer_name)}, ${escape(input.when)}</span></p>
<table style="border-collapse:collapse;margin:0 0 14px;font-size:15px">${rows}</table>
<p style="margin:0 0 6px"><strong>Summary</strong></p>
<p style="margin:0 0 16px;white-space:pre-wrap">${escape(summary)}</p>
<p style="margin:0 0 16px"><a href="${escape(url)}" style="background:#d81e1e;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">Open the conversation</a></p>
<p style="margin:0 0 16px;font-size:13px;color:#666">This link works on desktop only, so please use the LeadConnector mobile app to reply by phone.</p>
${messages ? `<p style="margin:0 0 6px"><strong>Latest messages</strong></p><div style="font-size:13px;color:#333">${messages}</div>` : ''}
</div>`;
	const text = [
		`Rockstar AI conversation summary, ${input.dealer_name}, ${input.when}`,
		details.map(([label, value]) => `${label}: ${value}`).join('\n'),
		`Summary:\n${summary}`,
		`Open the conversation (desktop): ${url}`,
		input.recent.length ? `Latest messages:\n${input.recent.join('\n')}` : ''
	]
		.filter(Boolean)
		.join('\n\n');
	return { subject, html, text };
}
