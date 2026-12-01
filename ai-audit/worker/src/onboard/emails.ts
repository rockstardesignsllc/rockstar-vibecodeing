import { dealDeskLines, type DealDeskRequest } from './dealdesk';
import type { ProductForms } from './products';
import type { Signup } from './signup';

export const escape = (text: string): string =>
	text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const row = (label: string, value: string): string =>
	value ? `<tr><td style="padding:6px 12px 6px 0;color:#5f6672;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:6px 0;color:#111;font-weight:600">${escape(value)}</td></tr>` : '';

const button = (href: string, label: string): string =>
	`<p style="margin:22px 0 0"><a href="${escape(href)}" style="display:inline-block;background:#e10600;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${label}</a></p>`;

const wrap = (eyebrow: string, title: string, body: string): string => `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#e10600;font-weight:700">${eyebrow}</p>
<h1 style="margin:0 0 12px;font-size:22px">${title}</h1>
${body}
</div>`;

export function reviewEmail(s: Signup, label: string, url: string): { subject: string; html: string } {
	const main = `${s.main.first} ${s.main.last}`.trim();
	return {
		subject: `New ${label} signup: ${s.dealership} is ready for approval`,
		html: wrap(
			`New ${label} client`,
			`${escape(s.dealership)} filled in the signup form`,
			`<p style="margin:0 0 16px;color:#333">Check the details, pick the snapshot and press Approve. The sub-account and logins are created only after you approve.</p>
<table style="border-collapse:collapse;font-size:15px">${row('Contact', main)}${row('Email', s.main.email)}${row('Phone', s.main.phone)}${row('Address', s.address_raw)}${row('Website', s.website)}${row('Submitted', s.submitted_at.replace('T', ' ').slice(0, 16) + ' UTC')}</table>
${button(url, 'Review and approve')}
<p style="margin:18px 0 0;font-size:13px;color:#5f6672">Staff who fill in the Staff Enrollment form show up on the review page automatically.</p>`
		)
	};
}

const linkOrText = (value: string): string =>
	/^https:\/\//.test(value) && !value.includes(' ') ? `<a href="${escape(value)}" style="color:#e10600">${escape(value)}</a>` : escape(value);

/** The Deal Desk answers as a table, with the line that tells Mat how to get it built. */
function deskSection(s: Signup, product: ProductForms, desk: DealDeskRequest): string {
	const rows = dealDeskLines(desk, product, s.website)
		.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#5f6672;white-space:nowrap;vertical-align:top">${escape(k)}</td><td style="padding:6px 0;color:#111;font-weight:600">${linkOrText(v)}</td></tr>`)
		.join('');
	return `<p style="margin:20px 0 6px;font-weight:700">Deal Desk to build</p>
<table style="border-collapse:collapse;font-size:15px">${rows}</table>
<p style="margin:10px 0 0;color:#333">To build it, tell Claude in the Rockstar project: <b>"Build the Deal Desk for ${escape(s.location_name ?? s.dealership)}."</b> These answers are also in a note on the client's contact in Rockstar Designs.</p>`;
}

export function dealDeskEmail(s: Signup, product: ProductForms, desk: DealDeskRequest): { subject: string; html: string } {
	const name = s.location_name ?? s.dealership;
	return {
		subject: `Deal Desk ordered: ${name} (${product.label})`,
		html: wrap(`${product.label} Deal Desk`, `${escape(name)} Deal Desk details are saved`, deskSection(s, product, desk))
	};
}

export function approvedEmail(s: Signup, product: ProductForms, link: string): { subject: string; html: string } {
	const label = product.label;
	const users = (s.users ?? [])
		.map(u => `<li>${escape(u.name)} (${escape(u.email)}), ${u.role}${u.error ? ` <b style="color:#b00020">not created: ${escape(u.error)}</b>` : ''}</li>`)
		.join('');
	const providers = s.lead_providers.join(', ');
	const steps = [
		'Buy the phone number in the sub-account (Settings > Phone Numbers).',
		`Start A2P 10DLC registration. Legal name: ${escape(s.legal_name || 'not given')}, ${escape(s.registration_type || 'type not given')}, EIN ${escape(s.ein || 'not given')}.`,
		'Set up the sending domain and the dealer subdomain on rockstarcrm.app.',
		s.crm_email ? `Point the ADF/XML lead routing at ${escape(s.crm_email)}.` : 'Ask the dealer for their CRM ADF/XML email.',
		providers ? `Connect the lead providers: ${escape(providers)}.` : '',
		'Tell each user to log in at app.rockstarinfo.com with "Forgot password" to set their password.',
		'Add Call Coach and the payment calculator if they bought them.'
	]
		.filter(Boolean)
		.map(step => `<li style="margin:0 0 6px">${step}</li>`)
		.join('');
	return {
		subject: `✅ ${s.location_name ?? s.dealership} is live in Rockstar (${label})`,
		html: wrap(
			`${label} sub-account created`,
			`${escape(s.location_name ?? s.dealership)} is live`,
			`<p style="margin:0 0 12px;color:#333">The sub-account was created from the snapshot. Logins made:</p>
<ul style="margin:0 0 16px;padding-left:20px">${users || '<li>None</li>'}</ul>
<p style="margin:0 0 6px;font-weight:700">Still to do by hand</p>
<ol style="margin:0;padding-left:20px;color:#333">${steps}</ol>
${s.deal_desk ? deskSection(s, product, s.deal_desk) : ''}
${button(link, 'Open the sub-account')}`
		)
	};
}
