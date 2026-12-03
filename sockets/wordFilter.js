// 🧼 The word filter for anything players type: names, write-in answers, fake answers, captions, guesses and lists.
// (Apple and Google both expect one in an app where players see what other players type.)
//
//   cleanText("what the fuck")  -> "what the f***"      strong swearing, slurs and crude sexual words, starred out
//   isBadName("FuckYou69")      -> true                 names are refused instead, and checked more strictly
//
// It works word by word, so "Scunthorpe", "cocktail", "Dick Van Dyke" and "snigger" are all fine. Mild words
// (damn, hell, crap) are fine too. It sees through capitals, accents, f.u.c.k, f u c k, sh1t, $hit, f*ck and fuuuck.
// The cards and questions in the decks never go through it: only what players type.

// A whole word that matches any of these is starred out
const BAD_WORDS = [
    // Strong swearing
    /^.*(fuck|motherf[au]).*$/,
    /^(fuk|fuks|fuking|fukin|fuker|fukers|fck|fcks|fcking|fckin|fcker|fucc|fuc|fuq|phuck|phuk|stfu|gtfo)$/,
    /^(bull|horse|dip|ape|bat|chicken|dog|no|holy|dumb|jack)?shit(s|z|e|ty|ting|tin|ter|ters|tier|tiest|head|heads|hole|holes|face|faced|show|post|bag|bags|load|stain|lord)?$/,
    /^.*(biatch|bitch|beotch).*$/,
    /^(ass|azz)(hole|holes|wipe|wipes|hat|hats|clown|clowns|face|fuck|munch)$/,
    /^.*cunt.*$/,
    /^(twat|twats|bollocks|wanker|wankers|wanking)$/,
    /^dick(head|heads|wad|wads|suck|sucker|suckers|face|less)$/,
    // Crude sexual words
    /^(pussy|pussies|pussys|cock(s)?suck(er|ers|ing|in)?|cum(s|shot|shots|ming|dump|slut)?|jizz|jizzed|dildo|dildos|blowjob|blowjobs|handjob|handjobs|rimjob|rimjobs|gangbang|gangbangs|bukkake|creampie|creampies|deepthroat|titties|titty|tits|clit|milf|milfs|boner|boners|horny|porn|porno|pornos|pornhub|pornstar|pornstars|hentai|xxx|upskirt|fleshlight|buttplug|buttplugs|fap|fapping)$/,
    /^(slut|sluts|slutty|slutbag|whore|whores|whored|whorehouse|whorebag|hoebag|skank|skanks|skanky)$/,
    /^(rape|rapes|raped|raping|rapist|rapists|molest|molests|molested|molester|molesters|pedo|pedos|pedophile|pedophiles|paedo|paedos|paedophile|paedophiles|bestiality|incest)$/,
    // Slurs
    /^(sand)?n[ie]gg(er|ers|a|as|az|ah|uh|let|lets|erish)$/,
    /^.*(nigga|niggu).*$/,
    /^(fag|fags|fagg|faggy|faggot|faggots|fagot|fagots|faggoty)$/,
    /^(retard|retards|retarded|retardo|tard|tards|libtard|libtards|fucktard)$/,
    /^(kike|kikes|chink|chinks|chinky|gook|gooks|spic|spics|spick|spicks|wetback|wetbacks|beaner|beaners|paki|pakis|raghead|ragheads|towelhead|towelheads|darkie|darkies|jigaboo|jigaboos|porchmonkey|pickaninny|golliwog|wop|wops|dago|dagos|tranny|trannies|trannys|shemale|shemales|lesbo|lesbos|dykes|halfbreed|zipperhead|camel ?jockey)$/,
    // Hate and self-harm
    /^(kkk|heilhitler|siegheil|kys)$/,
];

// Fine, even though a rule above would catch them
const FINE_WORDS = /^(scunthorpe|snigger|sniggers|sniggered|sniggering|niggardly|niggard|niggards|niggle|niggles|niggling|shitake|shittah|shittim)$/;

// Two or three words that are only bad together
const BAD_PHRASES = [
    /\bkill\s+(yo)?ur\s*self\b/giu,
    /\bheil\s+hitler\b/giu,
    /\bsieg\s+heil\b/giu,
    /\bwhite\s+power\b/giu,
    /\bchild\s+porn\w*\b/giu,
    /\bsuck\s+my\s+(dick|cock|balls)\b/giu,
    /\beat\s+my\s+ass\b/giu,
    /\bporch\s+monkey\b/giu,
];
// "cum" is also Latin
const FINE_PHRASES = [/\bcum\s+laude\b/iu];

// Parts of words that aren't allowed anywhere in a name ("xXfuckboyXx")
const BAD_IN_NAMES = /fuck|fuk(?!u)|cunt|nigger|nigga|fagg?ot|bitch|whore|cocksuck|motherf|hitler|rapist|pedophile|kkk|(^|bull|horse|dip|bat|ape|dog|holy|dumb|eat|big|lil|mr|mrs|ms|the|im|xx?)shit|blowjob|pussy|dildo|retard|milf|jizz|penis(?!ton)|vagina|1488|dickhead|bigdick|suckmy/;
const FINE_IN_NAMES = /scunthorpe|snigger|therapist|retardant|prenis|whoreson/g;

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '€': 'e', '£': 'l', '+': 't' };

// "Fück" -> "fuck"
const plain = (text) => String(text).normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase();
const unleet = (text) => [...text].map((c) => LEET[c] ?? c).join('');

// The ways one typed word could be meant: as it is, with letters for numbers, with stretched letters shortened
const readings = (word) => {
    const base = plain(word);
    const trimmed = base.replace(/[^\p{L}\p{N}]+$/u, '').replace(/^[^\p{L}\p{N}@$]+/u, '');
    const list = new Set([base, trimmed]);
    for (const w of [...list]) {
        list.add(unleet(w));
        list.add(unleet(w).replace(/[^a-z]/g, ''));
        list.add(unleet(w.replace(/1/g, 'l')).replace(/[^a-z]/g, ''));
    }
    for (const w of [...list]) {
        list.add(w.replace(/(.)\1{2,}/gu, '$1$1'));
        list.add(w.replace(/(.)\1{2,}/gu, '$1'));
    }
    list.delete('');
    return [...list];
};

// "f*ck", "f**k": each star could be any letter. The whole word has to be one of these.
const STARRED = ['fuck', 'fucks', 'fucker', 'fucking', 'shit', 'shits', 'shitty', 'bitch', 'bitches', 'cunt', 'cunts', 'nigger', 'niggers', 'nigga', 'niggas', 'faggot', 'faggots', 'whore', 'pussy', 'slut'];
const isStarred = (word) => {
    const w = plain(word).replace(/[^a-z*#]+/g, '');
    const letters = w.replace(/[*#]/g, '').length;
    if (!/[*#]/.test(w) || letters < 2) return false;   // "f***" is already starred out
    const pattern = new RegExp(`^${w.replace(/[*#]/g, '[a-z]')}$`);
    return STARRED.some((bad) => pattern.test(bad));
};

const isBadWord = (word) => {
    if (word.length < 2) return false;
    const ways = readings(word);
    if (ways.some((w) => FINE_WORDS.test(w))) return false;
    return ways.some((w) => BAD_WORDS.some((rule) => rule.test(w))) || isStarred(word);
};

const star = (text) => {
    const letters = [...text];
    const first = letters.findIndex((c) => /[\p{L}\p{N}@$]/u.test(c));
    return letters.map((c, i) => (i === first || /\s/.test(c) ? c : '*')).join('');
};

// Single letters with something between each one: "f u c k", "f.u.c.k", "f-u-c-k"
const SPACED = /(?<![\p{L}\p{N}])[\p{L}\p{N}@$!](?:[\s._\-*|/]{1,3}[\p{L}\p{N}@$!]){2,}(?![\p{L}\p{N}])/gu;
const WORD = /[\p{L}\p{N}\p{M}@$!*#+€£]+/gu;

/** The text with anything offensive starred out (anything that isn't text comes back unchanged) */
export function cleanText(text) {
    if (typeof text !== 'string' || !text.trim()) return text;
    let clean = text;
    BAD_PHRASES.forEach((phrase) => { clean = clean.replace(phrase, star); });
    clean = clean.replace(SPACED, (run) => (isBadWord(run.replace(/[\s._\-*|/]+/g, '')) ? star(run) : run));
    const isLatin = FINE_PHRASES.some((phrase) => phrase.test(clean));
    return clean.replace(WORD, (word) => {
        if (isLatin && /^cum$/i.test(word)) return word;
        return isBadWord(word) ? star(word) : word;
    });
}

/** A list of typed answers, each one cleaned */
export const cleanList = (items) => (Array.isArray(items) ? items.map(cleanText) : items);

/** Would this name upset people? Names are checked as a whole too, since they're often words run together. */
export function isBadName(name) {
    if (typeof name !== 'string' || !name.trim()) return false;
    if (cleanText(name) !== name) return true;
    const squashed = plain(name).replace(/[^\p{L}\p{N}@$!]/gu, '');
    return [squashed, unleet(squashed), unleet(squashed.replace(/1/g, 'l'))].some((way) => {
        const checked = way.replace(/(.)\1{2,}/gu, '$1$1').replace(FINE_IN_NAMES, '');
        return BAD_IN_NAMES.test(checked) || BAD_IN_NAMES.test(way.replace(/(.)\1+/gu, '$1').replace(FINE_IN_NAMES, ''));
    });
}
