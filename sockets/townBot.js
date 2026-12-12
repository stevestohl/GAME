// 🤖 Temple Town's computer players: what they bid, what they build and where they go at night.
// Plain functions, no sockets (sockets/town_handler.js works out the numbers and hands them over):
// node --test sockets/townBot.test.js
//
// A bot plays like a sensible newcomer: it wants land early, pays a bit over the asking price for lots in
// neighborhoods it already has a foot in, keeps some cash back for rent, builds when it can spare the money,
// and goes out where the night looks best once rent is taken off (or stays in when nowhere beats home).

const STEP = 10;
const floorTo = (n) => Math.floor(n / STEP) * STEP;

/** How much cash a bot keeps back (for rent) in this round of the game */
export const reserveFor = (round, totalRounds) => (round >= totalRounds ? 0 : round >= totalRounds - 1 ? 100 : 200);

/**
 * Secret bids for the lots on sale: { lotId: amount }. Each amount is at least the lot's price, in whole $10s,
 * and they never add up to more than the bot can spend.
 *   cash:       the bot's cash
 *   forSale:    [{ id, price, hood }]
 *   ownedHoods: { hoodId: how many lots there the bot owns already }
 *   round, totalRounds: where the game is (land is worth less near the end: fewer nights of rent)
 */
export function botBids({ cash, forSale = [], ownedHoods = {}, round = 1, totalRounds = 8, rng = Math.random }) {
    const spendable = cash - reserveFor(round, totalRounds);
    if (spendable <= 0 || !forSale.length) return {};
    const nightsLeft = Math.max(0, totalRounds - round + 1);
    // Keen early, careful late: in the last couple of rounds a lot barely pays for itself
    const keen = nightsLeft >= 4 ? 1 : nightsLeft >= 2 ? 0.6 : 0.2;

    // The lots it likes most first: where it owns some already (a Boss is worth a lot), then the pricier ones
    const ranked = [...forSale]
        .map((lot) => ({ lot, want: (ownedHoods[lot.hood] || 0) * 2 + lot.price / 100 + rng() * 1.5 }))
        .sort((a, b) => b.want - a.want);

    const bids = {};
    let left = spendable;
    let wanted = 0;
    for (const { lot } of ranked) {
        if (wanted >= 2) break;   // two lots a round at most: it needs cash to build too
        if (rng() > keen) continue;
        const extra = 1 + rng() * 0.35 + (ownedHoods[lot.hood] ? 0.15 : 0);
        const amount = Math.max(lot.price, floorTo(lot.price * extra));
        if (amount > left) continue;
        bids[lot.id] = amount;
        left -= amount;
        wanted += 1;
    }
    return bids;
}

/**
 * The lots a bot builds on this round, in order (each one paid for when it's built).
 *   cash: the bot's cash; lots: its own lots [{ id, hood, level, cost }] (cost: the next building's price, or null)
 */
export function botBuilds({ cash, lots = [], ownedHoods = {}, round = 1, totalRounds = 8, rng = Math.random }) {
    let left = cash - reserveFor(round, totalRounds);
    const order = lots
        .filter((l) => l.cost !== null && l.cost !== undefined && l.level < 2)
        .map((l) => ({ l, want: (ownedHoods[l.hood] || 0) + (l.level === 1 ? 1 : 0) + rng() }))
        .sort((a, b) => b.want - a.want)
        .map(({ l }) => l);
    const built = [];
    for (const lot of order) {
        if (lot.cost > left) continue;
        built.push(lot.id);
        left -= lot.cost;
    }
    return built;
}

/**
 * Where a bot goes tonight: a neighborhood id, or 'home'.
 *   hoods:   [{ id, payout, bill }]: tonight's payout there, and the rent + Boss fee this bot would pay there
 *   homePay: what staying in pays
 *   others:  how many other players are going out somewhere tonight
 */
export function botNight({ hoods = [], homePay = 100, others = 2, rng = Math.random }) {
    const total = hoods.reduce((sum, h) => sum + Math.max(0, h.payout), 0) || 1;
    const scored = hoods.map((h) => {
        // The busier a neighborhood looks, the more people will share it
        const crowd = others * (Math.max(0, h.payout) / total);
        return { id: h.id, net: h.payout / (1 + crowd) - h.bill };
    }).sort((a, b) => b.net - a.net);
    const best = scored[0];
    if (!best || best.net < homePay) return 'home';
    // Mostly the best, sometimes the next best (people don't all think alike), now and then anywhere that beats home
    const roll = rng();
    const fine = scored.filter((s) => s.net >= homePay);
    if (roll < 0.7 || fine.length < 2) return best.id;
    if (roll < 0.9) return fine[1].id;
    return fine[Math.floor(rng() * fine.length)].id;
}
