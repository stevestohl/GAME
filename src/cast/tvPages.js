/**
 * 📺 The cast games' TV pages: the same list as the TV's receiver (public/cast/receiver.html) and the apps'
 * CastCoordinator (Android and iPhone). A game's TV page has role=caster and its room code in the address.
 */
export const TV_PATHS = [
    '/couchcast', '/triviacast', '/listcast', '/mixup', '/town',
    '/spades', '/wordweave', '/dicecast', '/hotmic', '/fakeout', '/newsquiz',
];

/** A cast game's TV page: its room code, or null for any other page */
export function tvRoomCode(pathname, search = '') {
    if (!TV_PATHS.includes(pathname)) return null;
    const params = new URLSearchParams(search);
    if (params.get('role') !== 'caster') return null;
    return params.get('room') || null;
}

/** The same, for a page given as "/spades?room=CABC&role=caster" */
export function tvRoomCodeOf(page) {
    if (typeof page !== 'string' || !page.startsWith('/')) return null;
    const url = new URL(page, window.location.origin);
    return tvRoomCode(url.pathname, url.search);
}
