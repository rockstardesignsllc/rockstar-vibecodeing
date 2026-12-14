/**
 * Checks that an email address and a phone number belong to real, reachable people, so the map can't be filled with junk.
 * Email: tidy format, a known typo check, no throwaway inbox services, and a domain that actually takes mail (MX lookup).
 * Phone: a valid North American number (real area code and exchange rules, no 555 or placeholder numbers).
 */

/** Throwaway inbox services people use to dodge a real address. */
const DISPOSABLE_DOMAINS = new Set([
	'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com', 'sharklasers.com', 'grr.la',
	'10minutemail.com', '10minutemail.net', 'tempmail.com', 'temp-mail.org', 'temp-mail.io', 'tempmail.net', 'tempmailo.com', 'tempr.email',
	'throwawaymail.com', 'yopmail.com', 'yopmail.net', 'yopmail.fr', 'getnada.com', 'nada.email', 'dispostable.com', 'maildrop.cc',
	'mailnesia.com', 'mintemail.com', 'trashmail.com', 'trashmail.de', 'fakeinbox.com', 'mohmal.com', 'emailondeck.com', 'mailcatch.com',
	'spamgourmet.com', 'mytemp.email', 'burnermail.io', 'moakt.com', 'tmail.ws', 'tmpmail.org', 'tmpmail.net', 'inboxkitten.com',
	'mailpoof.com', 'mail.tm', 'emailfake.com', 'fakemail.net', 'mvrht.net', 'spambox.us', 'discard.email', 'harakirimail.com',
	'1secmail.com', '1secmail.org', '1secmail.net', 'linshiyouxiang.net', 'byom.de', 'mail7.io', 'mailsac.com', 'example.com', 'example.org',
	'test.com', 'email.com.test', 'fake.com', 'none.com', 'noemail.com', 'nomail.com', 'asdf.com', 'qwerty.com'
]);

/** Common slips of the finger on the big free providers, and what they meant. */
const DOMAIN_TYPOS: Record<string, string> = {
	'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
	'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmali.com': 'gmail.com',
	'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yhoo.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com',
	'hotmal.com': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com',
	'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com', 'outlook.co': 'outlook.com', 'outlook.con': 'outlook.com',
	'iclould.com': 'icloud.com', 'icloud.co': 'icloud.com', 'icoud.com': 'icloud.com', 'icloud.con': 'icloud.com',
	'aol.co': 'aol.com', 'aol.con': 'aol.com', 'comcast.com': 'comcast.net', 'att.com': 'att.net'
};

const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/;

/** Returns what's wrong with an email address's shape or domain, or an empty string when it looks right. */
export function emailFormatProblem(email: string): string {
	if (!EMAIL_PATTERN.test(email) || email.includes('..') || email.startsWith('.') || email.split('@')[0]?.endsWith('.')) {
		return 'Please check your email address.';
	}
	const domain = email.split('@')[1] ?? '';
	const meant = DOMAIN_TYPOS[domain];
	if (meant) return `Did you mean ${email.split('@')[0]}@${meant}? Please check your email address.`;
	if (DISPOSABLE_DOMAINS.has(domain)) return 'Please use your everyday email address, not a temporary one.';
	return '';
}

interface DnsAnswer {
	Status: number;
	Answer?: Array<{ type: number; data: string }>;
}

async function dnsRecords(name: string, type: 'MX' | 'A' | 'AAAA'): Promise<DnsAnswer> {
	const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`;
	const response = await fetch(url, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(3000) });
	if (!response.ok) throw new Error(`DNS lookup answered ${response.status}`);
	return (await response.json()) as DnsAnswer;
}

/**
 * True when the email's domain can receive mail: it has MX records, or (as mail servers allow) an address record.
 * A domain that says "no mail here" (null MX) or doesn't exist fails. If the lookup itself is down, the address gets the benefit of the doubt.
 */
export async function emailDomainTakesMail(email: string): Promise<boolean> {
	const domain = email.split('@')[1] ?? '';
	try {
		const mx = await dnsRecords(domain, 'MX');
		if (mx.Status === 3) return false;
		const hosts = (mx.Answer ?? []).filter((record) => record.type === 15).map((record) => record.data.trim().split(/\s+/)[1] ?? '');
		if (hosts.length > 0) return hosts.some((host) => host !== '.' && host !== '');
		const [a, aaaa] = await Promise.all([dnsRecords(domain, 'A'), dnsRecords(domain, 'AAAA')]);
		return (a.Answer ?? []).some((r) => r.type === 1) || (aaaa.Answer ?? []).some((r) => r.type === 28);
	} catch (error) {
		console.error('Prayer Map email lookup failed', domain, error);
		return true;
	}
}

/**
 * A 10 digit North American number in +1 format, or an empty string when it can't be a real phone.
 * Area code and exchange both start 2 to 9, area codes never have 9 in the middle, N11 service codes,
 * the 555 directory and movie exchange, toll free and premium codes and placeholder patterns are all refused.
 */
export function usPhone(digits: string): string {
	const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
	if (!/^\d{10}$/.test(ten)) return '';
	const area = ten.slice(0, 3);
	const exchange = ten.slice(3, 6);
	const line = ten.slice(6);
	if (!/^[2-9][0-8]\d$/.test(area) || /^[2-9]11$/.test(area)) return '';
	if (/^(800|833|844|855|866|877|888|900|976)$/.test(area)) return '';
	if (!/^[2-9]\d\d$/.test(exchange) || /^[2-9]11$/.test(exchange) || exchange === '555') return '';
	if (/^(\d)\1{9}$/.test(ten) || '0123456789'.includes(ten) || '9876543210'.includes(ten)) return '';
	if (/^(\d)\1{3}$/.test(line) && exchange.split('').every((d) => d === line[0])) return '';
	return `+1${ten}`;
}
