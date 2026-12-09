/**
 * 📊 Google Analytics (GA4 property "GAME-Temple", web stream for game-temple.org): visits, returning visitors,
 * rough location, browser and device, plus three game events (create_room, join_room, start_game).
 * It runs only on game-temple.org, which the iPhone and Android apps show too. Elsewhere it sends nothing unless testing is on (below).
 *
 * Privacy (keep the privacy page, features/Menu/PrivacyPolicy.jsx, true to this):
 * - Page addresses go without nicknames or room codes: only the path, plus ?role=, ?play= and utm_ links (see cleanUrl).
 * - Game events carry the game's name, whether it's on a TV, and the player's role: never a nickname, answer,
 *   room code, or the games' own player and device IDs.
 * - No ad features: Google signals and ad personalization are off, and ad storage is denied everywhere.
 * - In the EU, the rest of the EEA, the UK and Switzerland (Google tells by the visitor's IP address), the analytics cookie is
 *   denied: GA sends cookieless pings, so those visitors are counted but never recognized as returning.
 * - The privacy page's "Count visits from this device" switch (AnalyticsChoice.jsx) turns it all off on that device.
 *
 * Page views are sent here, one per page (trackPageSoon), so the address can be cleaned first. The web stream's
 * Enhanced measurement setting "Page changes based on browser history events" must be OFF, or GA would also send
 * each game page with the nickname in its address.
 *
 * Testing on localhost: localStorage.setItem('gtAnalyticsTest', '1'), then reload. Hits go to the same property
 * with debug_mode on, so they show in GA's DebugView. Remove the key afterwards.
 */

const MEASUREMENT_ID = 'G-D2Q5XW2VP9';
const OFF_KEY = 'gtNoAnalytics';

function readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}

const isLiveSite = typeof window !== 'undefined' && /(^|\.)game-temple\.org$/.test(window.location.hostname);
const isTesting = !isLiveSite && readStorage('gtAnalyticsTest') === '1';

// The European Union, Iceland, Liechtenstein, Norway, the UK and Switzerland
const EUROPE = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU',
    'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];

// The only parts of a page's address that GA gets besides its path (?name= and ?room= are left out)
const KEEP_PARAMS = ['role', 'play', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

let started = false;

// gtag.js reads the arguments object itself, so this has to be a plain function, not an arrow
function gtag() {
    window.dataLayer.push(arguments);
}

/** Which way this visit came in: the website in a browser, or one of the apps (they add GameTempleApp to the user agent) */
function appType() {
    const ua = navigator.userAgent || '';
    if (!/GameTempleApp/.test(ua)) return 'website';
    return /Android/i.test(ua) ? 'Android app' : 'iOS app';
}

function cleanUrl(location = window.location) {
    const params = new URLSearchParams(location.search);
    const kept = new URLSearchParams();
    KEEP_PARAMS.forEach((key) => { if (params.has(key)) kept.set(key, params.get(key)); });
    const query = kept.toString();
    return `${location.origin}${location.pathname}${query ? `?${query}` : ''}`;
}

/** Where the visitor came from: our own pages cleaned like above, another site's address without its query */
function cleanReferrer(referrer) {
    if (!referrer) return '';
    try {
        const url = new URL(referrer);
        return url.origin === window.location.origin ? cleanUrl(url) : `${url.origin}${url.pathname}`;
    } catch {
        return '';
    }
}

export function isCountingOn() {
    return readStorage(OFF_KEY) !== '1';
}

/** Loads Google Analytics, once, when it's allowed here. Call before the first page shows. */
export function startAnalytics() {
    if (started || !(isLiveSite || isTesting) || !isCountingOn()) return;
    started = true;
    window[`ga-disable-${MEASUREMENT_ID}`] = false;
    window.dataLayer = window.dataLayer || [];

    // No ad storage anywhere; no analytics cookie in Europe (the more specific region rule wins)
    const noAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    gtag('consent', 'default', { ...noAds, analytics_storage: 'denied', region: EUROPE });
    gtag('consent', 'default', { ...noAds, analytics_storage: 'granted' });

    gtag('js', new Date());
    gtag('set', { page_location: cleanUrl(), page_referrer: cleanReferrer(document.referrer) });
    gtag('set', 'user_properties', { app_type: appType() });
    gtag('config', MEASUREMENT_ID, {
        send_page_view: false,   // trackPageSoon sends them, with clean addresses
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        ...(isTesting ? { debug_mode: true } : {}),
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    document.head.appendChild(script);
}

/** The privacy page's switch: off stops counting this device (and forgets GA's visitor ID), on starts again */
export function setCounting(on) {
    try {
        if (on) localStorage.removeItem(OFF_KEY);
        else localStorage.setItem(OFF_KEY, '1');
    } catch { /* storage blocked: it lasts until the page closes */ }
    window[`ga-disable-${MEASUREMENT_ID}`] = !on;
    if (on) {
        startAnalytics();
        return;
    }
    // GA's cookies are _ga and _ga_<id>, set for the whole site (.game-temple.org) or this host
    const host = window.location.hostname;
    const domains = ['', host, `.${host.replace(/^www\./, '')}`];
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((name) => name.startsWith('_ga')).forEach((name) => {
        domains.forEach((domain) => {
            document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
        });
    });
}

let lastPage = null;
let pageTimer = null;

/**
 * One page view per page, sent a moment after the address changes: a redirect (/ to /home) or a page that
 * fixes up its own address straight away counts once, as where it ends up.
 */
export function trackPageSoon() {
    if (!started) return;
    // Events sent before the page view (joining a room, say) already belong to the new page
    gtag('set', { page_location: cleanUrl() });
    clearTimeout(pageTimer);
    pageTimer = setTimeout(() => {
        const page = cleanUrl();
        if (page === lastPage) return;
        const referrer = lastPage ?? cleanReferrer(document.referrer);
        lastPage = page;
        gtag('set', { page_location: page, page_referrer: referrer });
        gtag('event', 'page_view', { page_location: page, page_referrer: referrer, page_title: document.title });
    }, 400);
}

const joinedRooms = new Set();

/**
 * 🎲 Game events, from every game's socket (socket.js): create_room, join_room and start_game, with the game's
 * name (its socket namespace, like 'fakeout'). A room is joined again after every reconnect, so join_room
 * counts each room once per page load. Most games start with 'startGame'; Couch Cast starts with 'showRules'
 * (its host's start button opens the rules), so both count as start_game. Couch Cast on just phones runs on
 * the old Prompt 2 socket ('/prompt2'), so it's reported as 'couchcast', played on phones.
 */
export function trackGameEvent(namespace, event, data) {
    if (!started) return;
    const socketName = String(namespace || '/').replace(/^\//, '') || 'main';
    const phonesOnlyCouchCast = socketName === 'prompt2';
    const game = phonesOnlyCouchCast ? 'couchcast' : socketName;
    const info = data || {};
    if (event === 'createRoom') {
        const onTv = info.mode === 'tv' || info.playerName === 'Caster';
        const phones = info.mode === 'phones' || phonesOnlyCouchCast;
        gtag('event', 'create_room', { game, ...(onTv ? { play_on: 'tv' } : phones ? { play_on: 'phones' } : {}) });
    } else if (event === 'joinRoom') {
        const key = `${game}:${info.roomCode}`;
        if (joinedRooms.has(key)) return;
        joinedRooms.add(key);
        const role = new URLSearchParams(window.location.search).get('role');
        gtag('event', 'join_room', { game, ...(role ? { role } : {}) });
    } else if (event === 'startGame' || event === 'showRules') {
        gtag('event', 'start_game', { game });
    }
}
