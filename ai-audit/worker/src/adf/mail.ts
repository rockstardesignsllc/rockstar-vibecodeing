/** Turns a lead email into an `InboundEmail`, whether SendGrid Inbound Parse posted it or Cloudflare Email Routing delivered it. */
import PostalMime from 'postal-mime';
import { extractAdf, unescapeHtml } from './parse';
import type { InboundEmail } from './types';

const ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const MAX_ATTACHMENT_BYTES = 512_000;

export const addresses = (value: string): string[] => [...new Set((value.match(ADDRESS) ?? []).map(a => a.toLowerCase()))];

const formText = (form: FormData, name: string): string => {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
};

/** Every attachment but images and media is read, because providers label ADF files many ways (`.dat`, octet-stream, none); `extractAdf` decides. */
const mayHoldAdf = (type: string): boolean => !/^(image|audio|video)\//i.test(type);

/**
 * SendGrid's Inbound Parse post (multipart form): to, from, subject, text, html, envelope (JSON with the real
 * recipients) and attachment1..N files.
 */
export async function fromSendGrid(form: FormData): Promise<InboundEmail> {
	const envelope = formText(form, 'envelope');
	let envelopeTo: string[] = [];
	try {
		const parsed: unknown = JSON.parse(envelope || '{}');
		if (typeof parsed === 'object' && parsed !== null && 'to' in parsed && Array.isArray(parsed.to)) envelopeTo = parsed.to.filter((t): t is string => typeof t === 'string');
	} catch {
		envelopeTo = [];
	}
	const attachments: string[] = [];
	for (const [, value] of form.entries()) {
		if (typeof value === 'string') continue;
		if (value.size > MAX_ATTACHMENT_BYTES || !mayHoldAdf(value.type)) continue;
		attachments.push(await value.text());
	}
	return {
		to: addresses([...envelopeTo, formText(form, 'to'), formText(form, 'cc')].join(' ')),
		from: formText(form, 'from'),
		subject: formText(form, 'subject'),
		text: formText(form, 'text'),
		html: formText(form, 'html'),
		attachments
	};
}

/** A raw MIME message from Cloudflare Email Routing. `envelopeTo` is the address the routing rule matched. */
export async function fromMime(raw: ArrayBuffer, envelopeTo: string, envelopeFrom: string): Promise<InboundEmail> {
	const email = await PostalMime.parse(raw);
	const decoder = new TextDecoder();
	const attachments = email.attachments
		.filter(a => mayHoldAdf(a.mimeType) && (typeof a.content === 'string' ? a.content.length : a.content.byteLength) <= MAX_ATTACHMENT_BYTES)
		.map(a => (typeof a.content === 'string' ? a.content : decoder.decode(a.content)));
	const fromHeader = email.from ? `${email.from.name ?? ''} <${email.from.address ?? envelopeFrom}>`.trim() : envelopeFrom;
	return {
		to: addresses(envelopeTo),
		from: fromHeader,
		subject: email.subject ?? '',
		text: email.text ?? '',
		html: email.html ?? '',
		attachments
	};
}

/** The ADF document in an email: the plain text body first, then an XML attachment, then the HTML body. */
export function findAdf(email: InboundEmail): string | null {
	const fromAttachment = email.attachments.map(extractAdf).find((x): x is string => x !== null);
	/** An HTML body carries the XML escaped, so its real tags are stripped first and the escaped XML is then restored. */
	const fromHtml = (): string | null => extractAdf(unescapeHtml(email.html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ')));
	return extractAdf(email.text) ?? fromAttachment ?? fromHtml();
}
