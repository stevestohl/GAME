// 🤖 3 Ring Circus's computer players: meme captions and votes, and guesses in Draw It. (Quiz It uses triviaBot.js.)
// Plain functions, no sockets: node --test sockets/mixupBot.test.js
//
// Captions are written by us, not made up on the spot: a few for each of our own meme drawings (db/memeArt.js, by its
// id), and general "me when..." ones that work on any picture, for the memes admins upload. Two bots never write the
// same caption (two the same is "great minds" in this game, an instant double win). Bots never draw: Draw It turns go
// to people. As guessers they throw out a few wrong guesses and now and then get it, late, so people usually win it.

import { normalizeItem, isSameItem } from './listMatching.js';

export const ART_CAPTIONS = {
    'cat-laptop': ['Reply all? Don\'t mind if I do.', 'I\'m not on your keyboard. I AM your keyboard.', 'Working from home is going great', 'Sent your boss 400 letter Fs. You\'re welcome.'],
    'dog-meeting': ['Sorry, you were on mute', 'This meeting could have been a bark', 'Can everyone see my screen?', 'Let\'s circle back to the treats'],
    'goose-chase': ['Me leaving the party without saying goodbye', 'The goose has chosen violence today', 'When you said "nice goose" and it heard you', 'Cardio, but make it terrifying'],
    'trash-king': ['Living my best life', 'One man\'s trash is my whole kingdom', 'Me after one day without chores', 'Ruler of all I scavenge'],
    'sloth-race': ['Slow and steady wins... eventually', 'Me on a Monday morning', 'Personal best!', 'Did the race start yet?'],
    'penguin-beach': ['First vacation in 10 years and I forgot sunscreen', 'Out of office: forever', 'Finally, some warm weather. Wait, too warm.', 'This tuxedo was a mistake'],
    'ghost-mouse': ['Who\'s haunting who here?', 'Even ghosts have a nemesis', 'Me vs. one tiny spider', 'Boo! ...Please leave.'],
    'dino-bed': ['Arms too short to tuck in the corners', 'I made the bed. You didn\'t say make it well.', 'Extinct-ly how I make my bed', 'Mom said clean your room'],
    'robot-milk': ['Does not compute', 'Error 404: milk not found', 'Don\'t cry over spilled milk. Unless you\'re a robot. Then short-circuit.', 'I was told there would be oil'],
    'pizza-run': ['When the diet starts tomorrow', 'You\'ll never catch me alive!', 'Me escaping my responsibilities', 'Delivery? I\'m self-delivering.'],
    'burnt-toast': ['Chef\'s kiss', 'I followed the recipe. Mostly.', 'Dinner is served. Smoke alarm included.', 'It\'s not burnt, it\'s extra crispy'],
    'snowman-sun': ['Me at the beach without sunscreen', 'I\'m not crying, I\'m melting', 'This is fine', 'Summer body loading'],
    'cow-moon': ['Over the moon about this', 'Moo-n landing', 'Mom said I could be anything', 'Houston, we have a cow'],
    'bear-tent': ['Room service!', 'I\'m not breaking in, I\'m camping too', 'Did someone say snacks?', 'You were in MY spot'],
    'phone-hospital': ['Me at 1% when I need directions', 'Charge me or lose me', 'One more video, then bed', 'Battery low. Hopes high.'],
    'wizard-frog': ['It was supposed to be a prince', 'Wrong spell, my bad', 'Ribbit means sorry in frog', 'I asked for a frappe'],
    'grandma-guitar': ['Grandma\'s farewell tour', 'Knit one, shred two', 'Turn it up, sonny!', 'Bingo night got wild'],
    'fish-cat': ['This is a staring contest and I never blink', 'Dinner and a show', 'Just looking, I swear', 'Fish: 1, Cat: 0'],
    'wall-artist': ['Mom, I made you a mural', 'It\'s modern art, you wouldn\'t get it', 'The landlord will love this', 'My masterpiece, by the age of four'],
    'alien-sign': ['Take me to your Wi-Fi', 'Will work for space snacks', 'I come in peace. Mostly.', 'Earth: two stars. Would not visit again.'],
    'giant-sandwich': ['A light lunch', 'Just a little snack', 'Diet starts after this one', 'Eating my feelings, layer by layer'],
    'chicken-suitcase': ['Flying the coop', 'I\'m out. Good luck with the eggs.', 'Free range? More like free vacation.', 'Why did the chicken cross the airport?'],
    'octopus-busy': ['Me trying to do everything at once', 'Multitasking level: expert', 'Eight arms, zero free time', 'Me at work when the boss walks in'],
    'desk-papers': ['Just checking my email', 'I\'m almost done. Not.', 'Monday morning in one picture', 'Taxes, but make it a fort'],
    'sock-dryer': ['So that\'s where they go', 'Caught red-handed. Or red-socked.', 'Every dryer has one', 'Mystery solved'],
    'bird-alarm': ['Who wakes up at 5am on purpose?', 'Five more minutes!', 'Rise and shine. No.', 'The early bird can keep the worm'],
};

// For any picture (the memes admins upload): reactions, not descriptions
export const ANY_CAPTIONS = [
    'Me when someone says "quick question"', 'When the group chat goes silent after your joke', 'Me pretending to listen',
    'When you hear your name in someone else\'s conversation', 'Monday, again', 'My face when the Wi-Fi drops',
    'Me after one cup of coffee', 'When someone eats the leftovers you were saving', 'Me waiting for my food to arrive',
    'When the waiter brings someone else\'s order first', 'Me reading the instructions after it broke', 'When it\'s been five minutes and you already miss your bed',
    'My last brain cell during the meeting', 'Me when the boss says "we\'re a family here"', 'Trying to look busy',
    'When you open the fridge for the tenth time', 'When you remember something embarrassing from 2009', 'Me at the gym, taking a picture for proof',
    'When someone spoils the ending', 'Me reacting to my own bank balance', 'When they say "we need to talk"',
    'Me pretending I didn\'t see you at the store', 'When the plan was to sleep early', 'Mom: we have food at home. The food at home:',
    'Me after saying I\'d only watch one episode', 'When you finally find the TV remote', 'When the song you skipped comes back on shuffle',
    'Me hearing the ice cream truck', 'My plants when I finally water them', 'When you press "reply all" by accident',
    'When autocorrect ruins your text', 'Me when someone takes the last slice', 'The face you make while parallel parking',
    'When it\'s Friday at 4:59', 'When you step on a toy in the dark', 'Me listening to someone explain crypto',
    'When the cashier says "have a good day" and you say "you too" twice', 'Me after a five-minute walk', 'My dog when I say "walk"',
    'When you realize it\'s only Tuesday', 'Me dodging chores like', 'When the microwave beeps at 2am',
    'How I look in group photos', 'When the dentist asks how often I floss', 'When someone says "no offense"',
    'Me pretending I know the song lyrics', 'When you find money in an old coat', 'My face when someone asks "are you awake?"',
    'When the movie\'s about to start and you need the bathroom', 'Me thinking about the snacks in the car',
];

// Words to guess wrong with in Draw It (things people draw): never the right word
export const WRONG_GUESSES = ['cat', 'dog', 'house', 'tree', 'sun', 'car', 'fish', 'flower', 'snake', 'boat', 'pizza', 'robot',
    'balloon', 'banana', 'ghost', 'castle', 'hat', 'shoe', 'cloud', 'rainbow', 'bird', 'apple', 'spider', 'mountain', 'cake',
    'clock', 'rocket', 'umbrella', 'ladder', 'kite', 'turtle', 'snowman', 'guitar', 'chair', 'bridge', 'whale', 'cookie',
    'dragon', 'pencil', 'lamp'];

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const same = (a, b) => {
    const ka = normalizeItem(a);
    const kb = normalizeItem(b);
    return !!ka && !!kb && (ka === kb || isSameItem(ka, kb));
};

/** The art drawing's id for a meme ('cat-laptop' for 'art:cat-laptop'), or null for an uploaded picture */
export const artKey = (meme) => {
    const id = String(meme?._id || meme?.url || '');
    return id.startsWith('art:') ? id.slice(4) : null;
};

/** A bot's caption for this meme, different from every caption in `taken` */
export function botCaption(meme, taken = [], rng = Math.random) {
    const own = ART_CAPTIONS[artKey(meme)] || [];
    const fresh = (text) => !taken.some((t) => same(t, text));
    const first = own.length && rng() < 0.75 ? own : ANY_CAPTIONS;
    const second = first === own ? ANY_CAPTIONS : own;
    for (const list of [first, second]) {
        const options = list.filter(fresh);
        if (options.length) return pick(options, rng);
    }
    return null;
}

/** The caption a bot votes for: anyone's but its own (null if there's nothing else) */
export function botMemeVote(captions, playerId, rng = Math.random) {
    const others = (captions || []).filter((c) => c.playerId !== playerId);
    return others.length ? pick(others, rng).id : null;
}

export const BOT_GUESS_RIGHT = 0.35;   // how often a bot gets the drawing (before a person does)

/**
 * What a bot will guess in a Draw It round, and when: [{ at: ms after the drawing starts, text, right }].
 * A few wrong guesses spread over the clock and, some of the time, the right word late in the round.
 * `isRight(text)`: whether a guess would be right (the handler's own check), so a wrong guess never is.
 */
export function botGuessPlan(word, drawMs, isRight = () => false, rng = Math.random) {
    const plan = [];
    const wrongCount = 1 + Math.floor(rng() * 3);
    const words = WRONG_GUESSES.filter((w) => !isRight(w) && !same(w, word));
    for (let i = 0; i < wrongCount && words.length; i++) {
        const text = words.splice(Math.floor(rng() * words.length), 1)[0];
        plan.push({ at: Math.round(drawMs * (0.2 + rng() * 0.6)), text, right: false });
    }
    if (word && rng() < BOT_GUESS_RIGHT) plan.push({ at: Math.round(drawMs * (0.55 + rng() * 0.35)), text: word, right: true });
    return plan.sort((a, b) => a.at - b.at);
}
