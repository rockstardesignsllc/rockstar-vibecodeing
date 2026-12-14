/**
 * Pins go live right away unless a name is clearly against the faith, crude, sexual or a prank name.
 * Those wait for Mat or Dara on the moderation page. A held pin costs nothing, so the lists lean wide.
 * Whole word matching keeps real names safe ("Callahan", "Shelley", "Dickson", "Cockburn" pass the word list),
 * spaced out letters ("S a t a n") are joined first, and the full name is also read as one run so prank names
 * ("Mike Hunt", "Ben Dover") and words hidden across first and last name are caught.
 */

/** Whole words (after normalizing) that hold a pin. */
const HOLD_WORDS = new Set([
	// Against the faith
	'satan', 'satanic', 'satanism', 'satanist', 'lucifer', 'devil', 'demon', 'beelzebub', 'baphomet', 'antichrist', 'hailsatan', '666',
	'allah', 'allahuakbar', 'akbar', 'islam', 'islamic', 'muslim', 'moslem', 'quran', 'koran', 'jihad', 'mohammed', 'muhammad', 'mohammad',
	'atheist', 'atheism', 'witch', 'witchcraft', 'wicca', 'pagan', 'occult', 'hell', 'godless', 'heathen',
	// Profanity and slurs
	'fuck', 'fucker', 'fucking', 'fuk', 'fck', 'fuq', 'phuck', 'shit', 'shite', 'sht', 'bullshit', 'bitch', 'biatch', 'damn', 'goddamn', 'dammit',
	'cunt', 'whore', 'slut', 'skank', 'hoe', 'thot', 'bastard', 'ass', 'arse', 'asshole', 'ahole', 'jackass', 'dumbass', 'badass', 'piss', 'pissed',
	'prick', 'twat', 'wanker', 'wank', 'bollocks', 'crap', 'douche', 'douchebag', 'turd', 'stfu', 'wtf', 'omfg', 'lmao', 'lmfao',
	'nigger', 'nigga', 'niga', 'fag', 'faggot', 'dyke', 'tranny', 'retard', 'retarded', 'spic', 'chink', 'kike', 'wetback', 'gook', 'coon',
	'nazi', 'hitler', 'kkk', 'heil',
	// Sexual words and innuendo
	'sex', 'sexy', 'porn', 'porno', 'xxx', 'nude', 'nudes', 'naked', 'horny', 'orgasm', 'orgy', 'erotic', 'fetish', 'kinky', 'milf', 'dilf',
	'dick', 'dik', 'cock', 'penis', 'vagina', 'pussy', 'puss', 'boob', 'boobs', 'boobies', 'tits', 'titty', 'titties', 'nipple', 'nipples',
	'butt', 'butthole', 'booty', 'anal', 'anus', 'balls', 'ballsack', 'nutsack', 'scrotum', 'testicle', 'testicles', 'cum', 'cumming', 'jizz',
	'semen', 'dildo', 'vibrator', 'blowjob', 'handjob', 'rimjob', 'bj', 'stripper', 'hooker', 'pimp', 'deez', 'deeznuts', 'ligma', 'sugma',
	'bofa', 'sawcon', 'updog', 'weiner', 'wiener', 'schlong', 'boner', 'erection', 'hump', 'humping', 'shag', 'banging',
	'thicc', 'daddy', 'mommy', 'sugardaddy', 'onlyfans', 'pornhub', 'nsfw', '69', '420', 'weed', 'stoner', 'meth', 'cocaine'
]);

/** Strings caught anywhere, even inside a longer word. Only ones no real name contains. */
const HOLD_INSIDE = [
	'fuck', 'cunt', 'nigg', 'faggot', 'whore', 'slut', 'porn', 'pussy', 'dildo', 'blowjob', 'handjob', 'jizz', 'boob',
	'asshole', 'bitch', 'penis', 'vagina', 'orgasm', 'horny', 'satan', 'lucifer', 'allahu', 'jihad', 'hitler', 'deeznut', 'onlyfans', 'nsfw'
];

/** Prank names, read as the whole name run together ("mikehunt"). */
const PRANK_NAMES = [
	'mikehunt', 'mikehawk', 'mikeoxlong', 'mikeoxmall', 'mikerotch', 'mikelitoris', 'hughjass', 'hughjanus', 'hughgrection', 'hughmungus',
	'bendover', 'benderover', 'seymourbutts', 'seymorebutts', 'philmccracken', 'phillmccracken', 'dixienormous', 'moelester', 'molester',
	'heywoodjablome', 'heywoodjablowme', 'ivanatinkle', 'ivanatinkel', 'oliverclothesoff', 'ollieclothesoff', 'amandahugginkiss', 'harryballs',
	'harrybutts', 'harrysack', 'jackmehoff', 'jackmeoff', 'jackoff', 'jerkoff', 'anitadick', 'anitabath', 'craiginmyass', 'imahor', 'imahoe',
	'maihor', 'jennatools', 'wilmadickfit', 'patmcgroin', 'tess tickle', 'tesstickle', 'tesstickles', 'hairyballs', 'bigdick', 'bigcock',
	'sukmadik', 'sukmadick', 'suckmydick', 'suckmy', 'eatmy', 'lickmy', 'ligmaballs', 'sugmaballs', 'bofadeez', 'candicedick',
	'joemama', 'yomama', 'yourmom', 'urmom', 'mikelittoris', 'hughmongus', 'dickhertz', 'dickgozinya', 'barrymcockiner', 'isaacfreely',
	'neilanbob', 'kneelandbob', 'bennydick', 'rosebutt', 'anitapee', 'ivanapee', 'ivanapoop', 'pheliciaplease'
].map((name) => name.replace(/\s+/g, ''));

const normalize = (text: string): string =>
	text
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[@4]/g, 'a')
		.replace(/3/g, 'e')
		.replace(/[1!|]/g, 'i')
		.replace(/0/g, 'o')
		.replace(/[$5]/g, 's')
		.replace(/7/g, 't')
		.replace(/\+/g, 't');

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
	if (tokens.length > 1) out.push(tokens.join(''));
	return out;
}

/** Collapses stretched letters ("fuuuuck" to "fuck") so they can't slip past. */
const squeeze = (word: string): string => word.replace(/(.)\1{2,}/g, '$1');

function wordHit(word: string): string {
	for (const candidate of [word, squeeze(word), squeeze(word).replace(/(.)\1/g, '$1')]) {
		if (HOLD_WORDS.has(candidate)) return candidate;
		if (candidate.endsWith('s') && HOLD_WORDS.has(candidate.slice(0, -1))) return candidate.slice(0, -1);
		if (candidate.endsWith('es') && HOLD_WORDS.has(candidate.slice(0, -2))) return candidate.slice(0, -2);
	}
	return '';
}

function insideHit(text: string): string {
	const joined = squeeze(normalize(text).replace(/[^a-z0-9]+/g, ''));
	return HOLD_INSIDE.find((bad) => joined.includes(bad)) ?? PRANK_NAMES.find((prank) => joined === prank || joined.startsWith(prank)) ?? '';
}

/** Returns the reason a pin should wait for review, or an empty string when it can go live. */
export function holdReason(...fields: string[]): string {
	for (const field of fields) {
		const hit = words(field).map(wordHit).find(Boolean) ?? insideHit(field);
		if (hit) return `"${field}" looks like "${hit}"`;
	}
	return '';
}
