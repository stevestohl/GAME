import { TEAMS, seatName } from './SpadesTable.jsx';

// 🎙️ The announcer's calls during a hand of Spades (said on the TV by SpadesManager.jsx):
//   - who leads each trick ("Sam leads off.", "Over to Sam.")
//   - a wisecrack when a team has its books (made its bid), starts taking bags, piles them up, or a nil goes bust
// The wisecracks name a team, not a player, so the voice store keeps them and they're paid for once. The lead lines
// name a player, so they're made fresh each game: just three per player (12 short lines a table), taking turns.

const LEAD_LINES = [
    (name) => `${name} leads.`,
    (name) => `Over to ${name}.`,
];
const leadsOff = (name) => `${name} leads off.`;

/** The line for whoever leads now: `tricksDone` tricks are already in this hand */
export const leadLine = (room, seat, tricksDone) => {
    const name = seatName(room, seat);
    if (tricksDone === 0) return leadsOff(name);
    return LEAD_LINES[(tricksDone + room.handNumber) % LEAD_LINES.length](name);
};

/** Every lead line this table could hear, to fetch while the rules are read */
export const allLeadLines = (room) => [0, 1, 2, 3].flatMap((seat) => {
    const name = seatName(room, seat);
    return [leadsOff(name), ...LEAD_LINES.map((line) => line(name))];
});

// The wisecracks. `team` is "Blue team"; `name` is a player.
const MADE = [
    (team) => `${team} has their books! Anything more is a bag.`,
    (team) => `Book it! ${team} made their bid. Now duck!`,
    (team) => `${team} is home safe. Careful, it's bags from here.`,
    (team) => `That's the bid for ${team}. Time to play it low.`,
];
const FIRST_BAG = [
    (team) => `Paper or plastic, ${team}? That's a bag.`,
    (team) => `One too many, ${team}. Bag it up!`,
    (team) => `${team} just can't stop winning. That's a bag!`,
    (team) => `Easy there, ${team}. You're bagging now.`,
];
const PILING = [
    (team) => `${team}, those bags are piling up!`,
    (team) => `Somebody stop ${team}. They're hoarding bags!`,
    (team) => `Ten bags costs a hundred points, ${team}. Just saying.`,
    (team) => `${team} is starting a bag collection!`,
];
const NIL_BUST = [
    (name) => `Oops! There goes ${name}'s nil.`,
    (name) => `So much for nil, ${name}!`,
    (name) => `Nil? Not anymore, ${name}!`,
];

const pickOf = (lines, n) => lines[((n % lines.length) + lines.length) % lines.length];

// A team's bid so far this hand: the tricks its bidders promised (a Nil bid adds nothing), and how many they've taken
const teamTally = (hand, team) => {
    const bidders = [team, team + 2].filter((s) => hand.bids[s] > 0);
    const contract = bidders.reduce((sum, s) => sum + hand.bids[s], 0);
    const took = bidders.reduce((sum, s) => sum + hand.tricksWon[s], 0);
    return { contract, took, over: took - contract };
};

/**
 * What the announcer says as a trick is swept to its winner (who leads next), or null for nothing to remark on.
 * `said` remembers what's been said this hand, so each remark comes once. Returns { line, keys } (add the keys to `said`).
 */
export const trickRemark = (room, said) => {
    const hand = room.hand;
    const winner = hand?.lastTrick?.winner;
    if (!hand || winner === null || winner === undefined) return null;
    const handNo = room.handNumber || 1;
    const team = winner % 2;
    const teamName = `${TEAMS[team].name} team`;

    // A Nil bidder just took their first trick
    if (hand.bids[winner] === 0 && hand.tricksWon[winner] === 1) {
        const key = `nil-${winner}`;
        if (!said.has(key)) return { keys: [key], line: pickOf(NIL_BUST, handNo + winner)(seatName(room, winner)) };
    }
    const { contract, took, over } = teamTally(hand, team);
    if (contract <= 0) return null;
    if (took === contract) {
        const key = `made-${team}`;
        if (!said.has(key)) return { keys: [key], line: pickOf(MADE, handNo + team)(teamName) };
    }
    if (over >= 1) {
        // The pile after this hand: 10 bags costs 100 points
        const pile = (room.bagPiles?.[team] || 0) + over;
        if ((over >= 3 || pile >= 8) && !said.has(`pile-${team}`)) return { keys: [`pile-${team}`, `bag-${team}`], line: pickOf(PILING, handNo + team)(teamName) };
        if (!said.has(`bag-${team}`)) return { keys: [`bag-${team}`], line: pickOf(FIRST_BAG, handNo + team)(teamName) };
    }
    return null;
};
