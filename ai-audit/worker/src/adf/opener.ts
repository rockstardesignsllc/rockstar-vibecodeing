import { anthropicClient } from '../anthropic';
import type { Env } from '../types';
import type { AdfLead } from './types';

/** The opener line when a lead names no vehicle and asks nothing. */
export const BLANK_OPENER = 'What can I get you information on?';
const FALLBACK_OPENER = `Thanks for reaching out. ${BLANK_OPENER}`;
const MAX_OPENER_CHARS = 260;

const OPENER_SYSTEM = `You write the second half of a car dealership's first text message to a new internet lead. The dealership's workflow already starts the text with "Hi <first name>, this is <rep> with <dealership>." Your line comes right after that.

The lead did not pick a vehicle. Read the customer's comments and reply to what they actually asked or said, then move the conversation forward with ONE short question. When it fits, make that question offer two choices (for example "new or used?", "truck or SUV?") so it leads toward a visit. Do not name a day or time of day: you do not know when this text goes out, and the salesperson books the visit.

Rules:
- One or two short sentences, under 240 characters, plain text, no emoji, no greeting, no name, no sign-off.
- Never invent facts: no prices, payments, rates, approvals, stock, trade values or hours. If they ask for one of those, say you will get it for them and ask the question that gets you closer (what they are looking for, budget, timing, or when they can stop by).
- If the comments are only form data, a provider's boilerplate, or say nothing the customer actually wants, reply with exactly: ${BLANK_OPENER}
- Output only the line.`;

const hasVehicle = (lead: AdfLead): boolean => Boolean(lead.vehicle && (lead.vehicle.make.trim() || lead.vehicle.model.trim()));

/**
 * The line a no-vehicle opener text uses after its greeting: an answer to the customer's comments plus one question,
 * or "What can I get you information on?" when they wrote nothing. Empty when the lead names a vehicle, so dealer
 * workflows keep their vehicle opener. Never throws: a failed request falls back to a safe question.
 */
export async function openerLine(env: Env, dealerName: string, lead: AdfLead): Promise<string> {
	if (hasVehicle(lead)) return '';
	const comments = lead.comments.trim();
	if (!comments) return BLANK_OPENER;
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
		return text && text.length <= MAX_OPENER_CHARS ? text : FALLBACK_OPENER;
	} catch {
		return FALLBACK_OPENER;
	}
}
