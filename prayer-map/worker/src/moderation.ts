/**
 * Pins go live right away unless a name is clearly against the faith or crude.
 * Those wait for Mat or Dara on the moderation page. A held pin costs nothing, so the list leans wide.
 * Matching is by whole word (so "Callahan" and "Shelley" pass), with spaced out letters ("S a t a n") joined first.
 */
const HOLD_WORDS = new Set([
	'satan', 'satanic', 'satanism', 'satanist', 'lucifer', 'devil', 'demon', 'beelzebub', 'baphomet', 'antichrist', 'hailsatan', '666',
	'allah', 'allahuakbar', 'akbar', 'islam', 'islamic', 'muslim', 'moslem', 'quran', 'koran', 'jihad', 'mohammed', 'muhammad', 'mohammad',
	'atheist', 'atheism', 'witch', 'witchcraft', 'wicca', 'pagan', 'occult', 'hell',
	'fuck', 'fucker', 'shit', 'bitch', 'damn', 'cunt', 'pussy', 'whore', 'slut', 'nigger', 'nigga', 'fag', 'faggot', 'retard', 'porn', 'sex'
]);

const normalize = (text: string): string =>
	text
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[@4]/g, 'a')
		.replace(/3/g, 'e')
		.replace(/[1!|]/g, 'i')
		.replace(/0/g, 'o')
		.replace(/[$5]/g, 's');

/** Splits text into words, joining runs of single letters so "s.a.t.a.n" reads as "satan". */
function words(text: string): string[] {
	const tokens = normalize(text).split(/[^a-z0-9]+/).filter(Boolean);
	const out: string[] = [];
	let run = '';
	for (const token of tokens) {
		if (token.length === 1) {
			run += token;
			continue;
		}
		if (run) out.push(run);
		run = '';
		out.push(token);
	}
	if (run) out.push(run);
	const joined = tokens.join('');
	if (tokens.length > 1) out.push(joined);
	return out;
}

const matches = (word: string): boolean => HOLD_WORDS.has(word) || (word.endsWith('s') && HOLD_WORDS.has(word.slice(0, -1)));

/** Returns the reason a pin should wait for review, or an empty string when it can go live. */
export function holdReason(...fields: string[]): string {
	for (const field of fields) {
		const hit = words(field).find(matches);
		if (hit) return `"${field}" looks like "${hit}"`;
	}
	return '';
}
