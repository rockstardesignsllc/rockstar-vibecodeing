import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { WaitingText } from '../src/coach/ghl.ts';
import { dueTexts, isClosingAcknowledgement, needsReply } from '../src/leadwatch/unanswered.ts';

const NOW = Date.parse('2026-12-30T18:00:00.000Z');
const WAITED = NOW - 20 * 60 * 1000;

const waiting = (body: string, tags: string[] = []): WaitingText => ({
	conversationId: 'conv-1',
	contactId: 'contact-1',
	name: 'Pat Lee',
	phone: '555-555-0100',
	tags,
	body,
	at: WAITED
});

const SKIP = [
	'Thx you',
	'Got it, thank you',
	'Thanks Alfred!',
	'Will do!',
	'sounds good',
	'ok thanks',
	'thank u',
	'ty',
	'appreciate it',
	'perfect thanks',
	'got it',
	'will do',
	'k',
	'👍',
	'👍🏽',
	'Thanks!',
	'Ok thank you',
	'Okay thanks',
	'THX',
	'Thank You',
	'Thanks.',
	'Thanks,',
	'Sounds good!',
	'Got it, thank you!',
	'Thanks Alfred 👍',
	'ok thanks Alfred',
	'Will do 👍',
	'thanks so much',
	'Thank you so much!',
	'appreciate it!',
	'Perfect, thanks',
	'no problem',
	'you too'
];

const ALERT = [
	'thanks, what time Saturday?',
	'ok can you send pics',
	'Thanks but I need to reschedule',
	'What time Saturday?',
	'Can you send pics',
	'I need to reschedule',
	'Thanks, can you call me',
	'ok but Saturday does not work',
	'Got it, when can I come in?',
	'Will do, send the address',
	'Thanks Saturday',
	'yes',
	'3pm',
	'call me',
	'interested in the truck',
	'How much?',
	'ok can you send pics please'
];

describe('closing acknowledgements', () => {
	it('skips the Wildcat Dec 30 closers and the common variants', () => {
		for (const body of SKIP) {
			assert.equal(isClosingAcknowledgement(body), true, body);
			assert.equal(needsReply(waiting(body)), false, body);
		}
	});

	it('still alerts when the text has a question or a request', () => {
		for (const body of ALERT) {
			assert.equal(isClosingAcknowledgement(body), false, body);
			assert.equal(needsReply(waiting(body)), true, body);
		}
	});

	it('still skips opt-outs, reactions, staff contacts and sold ratings', () => {
		assert.equal(needsReply(waiting('STOP')), false);
		assert.equal(needsReply(waiting('Liked “See you at 3”')), false);
		assert.equal(needsReply(waiting('What time Saturday?', ['staff'])), false);
		assert.equal(needsReply(waiting('5', ['sold'])), false);
		assert.equal(needsReply(waiting('5')), true);
	});
});

describe('dueTexts', () => {
	it('does not queue a waited closer, and does queue a waited request', () => {
		assert.deepEqual(
			dueTexts([waiting('Will do!')], NOW, 0, {}).map(text => text.body),
			[]
		);
		assert.deepEqual(
			dueTexts([waiting('Thanks but I need to reschedule')], NOW, 0, {}).map(text => text.body),
			['Thanks but I need to reschedule']
		);
	});
});
