import { anthropicClient } from '../anthropic';
import type { Env } from '../types';
import type { AdfLead } from './types';

/** The opener line when a lead names no vehicle and asks nothing. */
export const BLANK_OPENER = 'What can I get you information on?';
const FALLBACK_OPENER = `Thanks for reaching out. ${BLANK_OPENER}`;
const MAX_OPENER_CHARS = 260;

/** Words that can appear in a contact-preference comment without asking for anything else. */
const PREFERENCE_WORDS = new Set([
	'a',
	'an',
	'and',
	'at',
	'be',
	'by',
	'call',
	'called',
	'calling',
	'calls',
	'can',
	'cell',
	'contact',
	'contacted',
	'do',
	'dont',
	"don't",
	'e-mail',
	'email',
	'emailed',
	'emailing',
	'emails',
	'for',
	'hello',
	'hi',
	'i',
	"i'm",
	'im',
	'in',
	'instead',
	'just',
	'me',
	'message',
	'messaged',
	'messaging',
	'messages',
	'mobile',
	'my',
	'never',
	'no',
	'not',
	'of',
	'on',
	'only',
	'or',
	'over',
	'phone',
	'phoned',
	'phones',
	'please',
	'pls',
	'prefer',
	'preference',
	'preferred',
	'rather',
	'reach',
	'sms',
	'text',
	'texted',
	'texting',
	'texts',
	'than',
	'thank',
	'thanks',
	'the',
	'through',
	'to',
	'via',
	'want',
	'with',
	'you'
]);

const CONTACT_WORDS = new Set([
	'call',
	'called',
	'calling',
	'calls',
	'contact',
	'contacted',
	'e-mail',
	'email',
	'emailed',
	'emailing',
	'emails',
	'message',
	'messaged',
	'messages',
	'messaging',
	'phone',
	'phoned',
	'phones',
	'sms',
	'text',
	'texted',
	'texting',
	'texts'
]);

const INFO_DELIVERY =
	/\b(?:carfax|car fax|price|pricing|quote|details|info|information|numbers|report|history|photos?|pictures?|sticker|payment|payments|out[- ]the[- ]door)\b/i;
const SEND_OR_EMAIL = /\b(?:e-?mail(?:ing|ed)?|send(?:ing)?|share|get you|getting you)\b/i;

/** Promises or agrees to reach the customer by text, including gerunds and "send you a text". */
const TEXT_PROMISE =
	/\btexting\b|\btext(?:s|ed)? you\b|\b(?:send|shoot|drop)(?:ing)? (?:you )?(?:a )?text\b|\b(?:by|over|via|through) text(?:ing|s)?\b|\btext(?:ing)? only\b|\bonly text(?:ing)?\b|\bkeep(?:ing)? it to text(?:ing|s)?\b|\bstick(?:ing)? to text(?:ing|s)?\b|\b(?:we|i)(?:['’]ll| will)(?: not| just| only)? text\b|\b(?:sms|message) you\b/i;

/** Promises or refuses a phone call. */
const CALL_PROMISE =
	/\b(?:we|i)(?:['’]ll| will| won['’]t| will not)(?: not)? call\b|\bgive you a call\b|\bphone you\b|\b(?:by|over|via|through) (?:phone|call)\b|\bcall(?:ing)? you\b|\bno (?:phone )?calls?\b/i;

/** Treats email as the contact method, rather than as a way to send requested information. */
const EMAIL_CONTACT_PROMISE =
	/\bemail only\b|\bonly email\b|\bkeep(?:ing)? it to e-?mail\b|\bstick(?:ing)? to e-?mail\b|\b(?:we|i)(?:['’]ll| will)(?: not| just| only)? e-?mail\b|\b(?:by|over|via|through) e-?mail\b/i;

/** Agrees to a contact preference, even when the method is named loosely. */
const PREFERENCE_AGREE =
	/\b(?:understood|no problem|got it|of course)\b[\s\S]*\b(?:text|texting|call|email|phone)\b|\bonly contact you\b|\bcontact you (?:only )?(?:by|through|via|over) (?:text|e-?mail|phone|call|texting)\b|\b(?:we|i)(?:['’]ll| will) only contact\b|\bkeep(?:ing)? it to (?:text|e-?mail|phone|call|texting)\b|\bstick(?:ing)? to (?:text|e-?mail|phone|call|texting)\b/i;

export const OPENER_SYSTEM = `You write the second half of a car dealership's first message to a new internet lead. The greeting is already written. Your line comes right after it, and the same line is used in the email and the text.

The lead did not pick a vehicle. Read the customer's comments and reply to what they actually asked or said, then move the conversation forward with ONE short question. When it fits, make that question offer two choices (for example "new or used?", "truck or SUV?") so it leads toward a visit. Do not name a day or time of day: you do not know when this goes out, and the salesperson books the visit.

Rules:
- One or two short sentences, under 240 characters, plain text, no emoji, no greeting, no name, no sign-off.
- Never invent facts: no prices, payments, rates, approvals, stock, trade values or hours. If they ask for one of those, say you will get it for them and ask the question that gets you closer (what they are looking for, budget, timing, or when they can stop by).
- Do not say how they will be contacted, and do not agree to a contact preference such as text-only or no calls. Some leads have no phone number.
- If they asked for information, you may say you will send it, including by email. That is not a contact-method promise.
- If the comments are only a contact preference (for example "don't call me" or "text only"), or only form data, boilerplate, or nothing they actually want, reply with exactly: ${BLANK_OPENER}
- Output only the line.`;

const hasVehicle = (lead: AdfLead): boolean => Boolean(lead.vehicle && (lead.vehicle.make.trim() || lead.vehicle.model.trim()));

const normalizeComment = (comments: string): string =>
	comments
		.toLowerCase()
		.replace(/[’']/g, "'")
		.replace(/[^a-z0-9'\-\s]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** True when the comments only say how the customer wants to be contacted, with no other ask. */
export function isPreferenceOnlyComment(comments: string): boolean {
	const tokens = normalizeComment(comments).split(' ').filter(Boolean);
	if (tokens.length === 0) return false;
	if (!tokens.some(token => CONTACT_WORDS.has(token))) return false;
	return tokens.every(token => PREFERENCE_WORDS.has(token));
}

const isInfoByEmail = (sentence: string): boolean => INFO_DELIVERY.test(sentence) && SEND_OR_EMAIL.test(sentence);

/** True when a sentence promises a contact method or agrees to a contact preference. */
export function isContactPromise(sentence: string): boolean {
	if (TEXT_PROMISE.test(sentence) || CALL_PROMISE.test(sentence) || PREFERENCE_AGREE.test(sentence)) return true;
	if (isInfoByEmail(sentence)) return false;
	return EMAIL_CONTACT_PROMISE.test(sentence);
}

const splitSentences = (text: string): string[] => text.match(/[^.!?]+(?:[.!?]+|$)/g)?.map(part => part.trim()).filter(Boolean) ?? [];

/**
 * Drop sentences that promise a contact method. Keep a helpful remainder, such as an offer to email a Carfax.
 * If nothing usable is left, fall back to the blank opener.
 */
export function sanitizeOpenerLine(text: string): string {
	if (!text.trim()) return '';
	const kept = splitSentences(text).filter(sentence => !isContactPromise(sentence));
	return kept.join(' ').replace(/\s+/g, ' ').trim() || BLANK_OPENER;
}

/**
 * The line a no-vehicle opener text uses after its greeting: an answer to the customer's comments plus one question,
 * or "What can I get you information on?" when they wrote nothing. Empty when the lead names a vehicle, so dealer
 * workflows keep their vehicle opener. Never throws: a failed request falls back to a safe question.
 */
export async function openerLine(env: Env, dealerName: string, lead: AdfLead): Promise<string> {
	if (hasVehicle(lead)) return '';
	const comments = lead.comments.trim();
	if (!comments || isPreferenceOnlyComment(comments)) return BLANK_OPENER;
	try {
		const response = await anthropicClient(env).beta.messages.create({
			model: env.MODEL,
			max_tokens: 300,
			betas: ['server-side-fallback-2026-07-01'],
			fallbacks: 'default',
			system: [{ type: 'text', text: OPENER_SYSTEM, cache_control: { type: 'ephemeral' } }],
			output_config: { effort: 'low' },
			messages: [{ role: 'user', content: `<dealership>${dealerName}</dealership>\n<customer_comments>\n${comments.slice(0, 2000)}\n</customer_comments>\nWrite the line.` }]
		});
		if (response.stop_reason === 'refusal') return FALLBACK_OPENER;
		const text = response.content
			.flatMap(block => (block.type === 'text' ? [block.text] : []))
			.join(' ')
			.replace(/\s+/g, ' ')
			.trim()
			.replace(/^"|"$/g, '');
		if (!text) return FALLBACK_OPENER;
		const cleaned = sanitizeOpenerLine(text);
		return cleaned.length <= MAX_OPENER_CHARS ? cleaned : FALLBACK_OPENER;
	} catch {
		return FALLBACK_OPENER;
	}
}
