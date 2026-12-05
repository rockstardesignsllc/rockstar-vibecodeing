/** Rules every lead email goes through, wherever it is handled or tried out. */
import type { AdfLead } from './types';

/** The AWS intake's skip rules, kept so a dealer sees the same leads after it moves here. */
const BLOCKED_IN_BODY = ['fchabot88@hotmail.com'];
const SKIPPED_SUBJECT_TEXT = 'Phone';

/** Why a lead email is skipped instead of delivered, or empty when it goes through. */
export function skipReason(xml: string, subject: string): string {
	const blocked = BLOCKED_IN_BODY.find(b => xml.toLowerCase().includes(b));
	if (blocked) return `blocked sender ${blocked}`;
	if (subject.includes(SKIPPED_SUBJECT_TEXT)) return `subject contains "${SKIPPED_SUBJECT_TEXT}"`;
	return '';
}

/** "First Last (phone, email)" for the lead log. */
export const customerOf = (lead: AdfLead): string => {
	const name = `${lead.first_name} ${lead.last_name}`.trim() || 'No name';
	const reach = [lead.phone, lead.email].filter(Boolean).join(', ');
	return reach ? `${name} (${reach})` : name;
};

/** The leads-domain address an email was sent to, for logging an email no dealer owns. */
export const leadAddressOf = (recipients: string[]): string => recipients.find(r => r.endsWith('@leads.rockstarcrm.app')) ?? recipients[0] ?? '';
