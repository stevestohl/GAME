// 🤖 Couch Cast's computer players (the TV game, couchcast_handler.js, and just phones, prompt2_handler.js).
// Plain functions, no sockets: node --test sockets/couchcastBot.test.js
//
// It's a card game, so a bot never has to write anything: it's dealt a hand like everyone else and plays a card that
// fits the blank, in the wording the phones would show. As the judge it picks a prompt and a winner, both at random
// (a bot has no sense of humor, and pretending otherwise would only make it look like it favors someone).
// It never uses the write-in and never pays for a new hand.

/** How a card reads in a prompt's blank, as the phones show it (src/features/CouchCast/CouchCastWritingPlayer.jsx) */
export function cardForSlot(card, slot) {
    const kinds = card?.kinds || [];
    switch (slot) {
        case 'thing':
        case 'action':
            return { fits: kinds.includes(slot), text: card.text };
        case 'verb':
            return card.forms?.verb ? { fits: true, text: card.forms.verb } : { fits: false, text: card.text };
        case 'word':
            return card.forms?.bare ? { fits: true, text: card.forms.bare } : { fits: false, text: card.text };
        default:
            return { fits: true, text: card?.text };
    }
}

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

/** The card a bot plays from its hand for this blank: { card, text } (null with an empty hand) */
export function botCard(hand, slot = 'any', rng = Math.random) {
    const cards = (hand || []).filter((c) => c && c.text);
    if (!cards.length) return null;
    const shown = cards.map((card) => ({ card, ...cardForSlot(card, slot) }));
    const fits = shown.filter((c) => c.fits);
    const { card, text } = pick(fits.length ? fits : shown, rng);
    return { card, text };
}

/** The prompt a bot judge picks from the ones on offer */
export const botPrompt = (options, rng = Math.random) => ((options || []).length ? pick(options, rng) : null);

/** The answer a bot judge crowns: one of the submissions' playerIds */
export const botWinner = (submissions, rng = Math.random) => {
    const list = (submissions || []).filter((s) => s && s.playerId);
    return list.length ? pick(list, rng).playerId : null;
};
