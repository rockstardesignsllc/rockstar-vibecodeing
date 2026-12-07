import { MANUAL_FEATURES } from './access';
import { dealDeskLines, type DealDeskRequest } from './dealdesk';
import { hoursText } from './hours';
import type { ProductForms } from './products';
import type { EnrolledStaff, Signup } from './signup';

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

const dealerType = (s: Signup): string =>
	s.dealer_type === 'franchise' ? 'Franchise' : s.dealer_type === 'independent' ? `Independent${s.subprime ? ', sub-prime specialist' : ''}` : '';

export function reviewEmail(s: Signup, label: string, url: string): { subject: string; html: string } {
	const main = `${s.main.first} ${s.main.last}`.trim();
	return {
		subject: `New ${label} signup: ${s.dealership} is ready for approval`,
		html: wrap(
			`New ${label} client`,
			`${escape(s.dealership)} filled in the signup form`,
			`<p style="margin:0 0 16px;color:#333">Check the details, pick the snapshot and press Approve. The sub-account and logins are created only after you approve.</p>
<table style="border-collapse:collapse;font-size:15px">${row('Contact', main)}${row('Email', s.main.email)}${row('Phone', s.main.phone)}${row('Address', s.address_raw)}${row('Website', s.website)}${row('Type', dealerType(s))}${row('Current CRM', s.current_crm ?? '')}${row('Lead address made', s.lead_address ?? '')}${row('Submitted', s.submitted_at.replace('T', ' ').slice(0, 16) + ' UTC')}</table>
${s.last_error ? `<p style="margin:14px 0 0;color:#b00020">${escape(s.last_error)}</p>` : ''}
${button(url, 'Review and approve')}
<p style="margin:18px 0 0;font-size:13px;color:#5f6672">${s.source === 'web' ? 'Staff the dealer adds on the staff page show up on the review page automatically. The welcome email to the dealer waits there for you to send.' : 'Staff who fill in the Staff Enrollment form show up on the review page automatically.'}</p>`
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
	const connected = s.setup?.lead_routing;
	const steps = [
		s.source === 'web' && !connected
			? "On the review page, Connect the sub-account: paste its Private Integration token and the ADF/XML Leads (intake) workflow's webhook URL. That builds the Dealership Sales Calendar, its reminders and the staff tags, and starts delivering leads held for this dealer."
			: '',
		`Set by hand in the sub-account's features: ${MANUAL_FEATURES.join('; ')}.`,
		'Buy the phone number in the sub-account (Settings > Phone Numbers).',
		`Start A2P 10DLC registration. Legal name: ${escape(s.legal_name || 'not given')}, ${escape(s.registration_type || 'type not given')}, EIN ${escape(s.ein || 'not given')}.`,
		'Set up the sending domain and the dealer subdomain on rockstarcrm.app.',
		s.lead_address ? '' : s.crm_email ? `Point the ADF/XML lead routing at ${escape(s.crm_email)}.` : 'Ask the dealer for their CRM ADF/XML email.',
		s.lead_address && !s.welcome?.sent_at ? `Send the welcome email with their lead address (${escape(s.lead_address)}) from the review page.` : '',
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

/** The first draft of the email to the person who enrolled, which Mat can edit on the review page before sending. */
export function welcomeDraft(s: Signup, staffLink: string): { subject: string; text: string } {
	const first = s.main.first || 'there';
	const address = s.lead_address ?? '';
	const crm = s.crm_email
		? `Keep your current lead routing to your CRM in place. Add our address as an extra lead email; we also send every lead on to your CRM (${s.crm_email}) once our AI has worked it.`
		: 'Keep your current lead routing to your CRM in place and add our address as an extra lead email.';
	return {
		subject: `We've got your enrollment, ${s.dealership}! Here's your lead address`,
		text: [
			`Hi ${first},`,
			`Thank you for enrolling ${s.dealership} with Rockstar! We have your information and our team is already working on your setup.`,
			'Here is the address you need to send to ALL of your lead providers (AutoTrader, Cars.com, CarGurus, CARFAX, Facebook, your website provider, your OEM programs and any others) so we can receive your leads for the AI to handle:',
			address,
			`Ask each provider to send leads to that address in ADF/XML format. ${crm}`,
			`Need to add more of your team? Use this link any time: ${staffLink}`,
			"What happens next: we're building your account now. Each staff member will get a login email, and we'll reach out with your next steps very soon.",
			'Questions? Just reply to this email.',
			'Welcome to the Rockstar family!\nThe Rockstar Team'
		].join('\n\n')
	};
}

const linkify = (escaped: string): string =>
	escaped.replace(/https:\/\/[^\s<]+/g, url => `<a href="${url}" style="color:#e10600">${url}</a>`);

/** Mat's plain-text draft as the HTML email: paragraphs, links, and the lead address in a box that stands out. */
export function welcomeHtml(text: string, leadAddress: string): string {
	const paragraphs = text
		.split(/\n{2,}/)
		.map(p => p.trim())
		.filter(Boolean)
		.map(p =>
			leadAddress && p === leadAddress
				? `<p style="margin:18px 0;padding:16px 18px;border:2px solid #e10600;border-radius:12px;background:#fff5f5;font-size:20px;font-weight:700;text-align:center;word-break:break-all">${escape(p)}</p>`
				: `<p style="margin:0 0 14px;line-height:1.55">${linkify(escape(p)).replace(/\n/g, '<br>')}</p>`
		)
		.join('\n');
	return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111;font-size:16px">${paragraphs}</div>`;
}

export function staffAddedEmail(s: Signup, added: EnrolledStaff[], url: string): { subject: string; html: string } {
	const name = s.location_name ?? s.dealership;
	const list = added
		.map(m => `<li>${escape(`${m.first} ${m.last}`)} (${escape(m.email)}), ${m.role === 'admin' ? 'Administrator' : 'User'}${m.receives_leads ? ', receives leads' : ''}${m.title ? `, ${escape(m.title)}` : ''}. Hours: ${escape(hoursText(m.hours))}</li>`)
		.join('');
	return {
		subject: `${name} added ${added.length} staff member${added.length === 1 ? '' : 's'}`,
		html: wrap(
			'Staff added after approval',
			`New staff at ${escape(name)}`,
			`<p style="margin:0 0 12px;color:#333">The sub-account already exists, so these logins are not made yet. Open the review page, tick them and press Finish creating, then Connect again to add lead-takers to the calendar.</p><ul>${list}</ul>${button(url, 'Open the review page')}`
		)
	};
}
