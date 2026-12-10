import { useSyncExternalStore } from 'react';
import { toast } from 'react-toastify';
import { isInApp } from '../inApp.js';

/**
 * 📺 Google Cast from the website: Chrome on a computer or an Android phone can cast Game Temple to a Chromecast
 * or Google TV. The TV runs its own page, public/cast/receiver.html (Cast app "Game Temple", 4EC063B0, in the
 * Google Cast SDK Developer Console), and this page tells it what to show over the channel below.
 *
 * This file loads Google's Cast library (only in Chrome, never in the apps or on the TV itself), keeps track of
 * whether a TV is around and whether we're casting, and passes messages to and from the TV. CastCoordinator.jsx
 * decides what the TV shows; CastButton.jsx is the cast button and the TV remote in the nav bar.
 *
 * While the Cast app is unpublished, only TVs registered in the console can run it, so nobody else sees a cast
 * button yet.
 *
 * Chrome doesn't look for TVs until someone uses its Cast feature (Chromium's kDelayMediaSinkDiscovery), so on a
 * fresh start it says there's no TV even with one on. Opening Chrome's list of TVs makes it look, so the lobby's
 * banner opens that list whenever Chrome can cast, and a device that has cast before always gets the nav's button.
 *
 * Testing without a TV: localStorage.gtCastTest = '1' pretends there's a TV. Casting to it shows the TV's page
 * (receiver.html in its test mode) small in the corner of this one. Like Chrome, it takes a few seconds to say
 * there's a TV.
 */

const APP_ID = '4EC063B0';
const NAMESPACE = 'urn:x-cast:org.gametemple.cast';
const CAST_LIBRARY = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';

const NO_TV = { showing: null, page: null, pause: '' };
/** Set once this device has cast, so the nav's cast button shows even before Chrome has looked for TVs */
const CAST_BEFORE = 'gtHasCast';

const readCastBefore = () => {
    try {
        return localStorage.getItem(CAST_BEFORE) === '1';
    } catch {
        return false;
    }
};

/**
 * canCast: Chrome's Cast library is ready, so its list of TVs can open (it looks for TVs as it opens)
 * available: Chrome has found a TV that can run Game Temple
 * castBefore: this device has cast before
 * connecting / connected: casting is starting / on, to deviceName
 * tv: what the TV says it shows: showing 'waiting', 'game' or 'offline', its page, and its pause button's label
 *     ('Pause the game', 'Resume the game', or '' when it has none)
 */
let state = { canCast: false, available: false, castBefore: false, connecting: false, connected: false, deviceName: '', tv: NO_TV };
const listeners = new Set();
const messageListeners = new Set();
/** How messages reach the TV: Google Cast, or the pretend TV ({ send, request, stop }) */
let transport = null;
let started = false;

export const getCastState = () => state;
export const subscribeCast = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
/** The cast state, for a component (it redraws when the state changes) */
export const useCast = () => useSyncExternalStore(subscribeCast, getCastState);

const update = (changes) => {
    state = { ...state, ...changes };
    if (state.connected && !state.castBefore) {
        state.castBefore = true;
        try {
            localStorage.setItem(CAST_BEFORE, '1');
        } catch { /* storage is off */ }
    }
    // For the styles: while casting, the nav bar (the TV remote) stays above a paused game (cards.css)
    document.documentElement.toggleAttribute('data-gt-casting', state.connected);
    listeners.forEach((listener) => listener());
};

/** Hears every message from the TV; returns a function that stops listening */
export const onTVMessage = (listener) => {
    messageListeners.add(listener);
    return () => messageListeners.delete(listener);
};

function received(message) {
    if (!message || typeof message !== 'object') return;
    if (message.type === 'status') {
        update({ tv: { showing: message.showing || null, page: message.page || null, pause: message.pause ?? state.tv.pause } });
    } else if (message.type === 'pauseState') {
        update({ tv: { ...state.tv, pause: message.state || '' } });
    }
    messageListeners.forEach((listener) => listener(message));
}

/** Sends the TV a message; the promise settles once it's on its way */
export function sendToTV(message) {
    if (!state.connected || !transport) return Promise.resolve();
    return transport.send(message);
}

/** Sends the TV a message and waits for its answer of the given type (null if none comes) */
export function askTV(message, answerType, wait = 4000) {
    return new Promise((resolve) => {
        if (!state.connected) {
            resolve(null);
            return;
        }
        let stopListening = () => {};
        const timer = setTimeout(() => {
            stopListening();
            resolve(null);
        }, wait);
        stopListening = onTVMessage((answer) => {
            if (answer.type !== answerType) return;
            clearTimeout(timer);
            stopListening();
            resolve(answer);
        });
        sendToTV(message);
    });
}

/** Opens Chrome's list of TVs. If casting can't start, says so. */
export async function startCasting() {
    if (!transport) return;
    const error = await transport.request();
    if (!error) return;
    // With no TV found, the likeliest reason is there isn't a Chromecast or Google TV here: mirroring still works
    if (!state.available) toast("📺 Couldn't find a Chromecast or Google TV. You can mirror this device to your TV instead.");
    else toast(`📺 Couldn't start casting (${error}). Try again in a moment.`);
}

let stoppedOnPurpose = false;

/** Stops casting: the TV goes back to its home screen */
export function stopCasting() {
    stoppedOnPurpose = true;
    if (transport) transport.stop();
}

/** Whether the cast that just ended was stopped from our Stop casting button (asking clears it) */
export function takeStoppedOnPurpose() {
    const was = stoppedOnPurpose;
    stoppedOnPurpose = false;
    return was;
}

/** Whether this browser might cast: Chrome or Edge on a computer or Android, not the apps, not the TV's own page */
function mightCast() {
    if (isInApp) return false;
    if (window.self !== window.top) return false;   // in a frame: the TV's receiver page shows the site in one
    const ua = navigator.userAgent;
    if (/CrKey|iPhone|iPad|iPod/.test(ua)) return false;
    if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return false;   // an iPad asking for the computer site
    return !!window.chrome;
}

/** Starts looking for TVs, once, a moment after the page has loaded (casting can wait a second; the game can't) */
export function startLookingForTVs() {
    if (started || typeof window === 'undefined') return;
    started = true;
    let pretend = false;
    try {
        pretend = localStorage.getItem('gtCastTest') === '1';
    } catch { /* storage is off */ }
    if (pretend && window.self === window.top) {
        update({ castBefore: readCastBefore() });
        transport = pretendTV();
        return;
    }
    if (!mightCast()) return;
    update({ castBefore: readCastBefore() });
    const load = () => {
        window.__onGCastApiAvailable = (isAvailable) => {
            if (isAvailable) transport = googleCast();
        };
        const script = document.createElement('script');
        script.src = CAST_LIBRARY;
        script.async = true;
        document.head.appendChild(script);
    };
    if (document.readyState === 'complete') setTimeout(load, 1000);
    else window.addEventListener('load', () => setTimeout(load, 1000), { once: true });
}

// MARK: Google Cast

function googleCast() {
    const { framework } = window.cast;
    const context = framework.CastContext.getInstance();
    context.setOptions({
        receiverApplicationId: APP_ID,
        // A new page of this site (the join page, say) carries on casting
        autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
    });
    let session = null;
    const onMessage = (namespace, text) => {
        try {
            received(JSON.parse(text));
        } catch { /* not one of ours */ }
    };
    const showState = () => {
        const castState = context.getCastState();
        update({
            available: castState !== framework.CastState.NO_DEVICES_AVAILABLE,
            connecting: castState === framework.CastState.CONNECTING,
        });
    };
    const attach = (now) => {
        if (now === session) return;
        if (session) session.removeMessageListener(NAMESPACE, onMessage);
        session = now;
        if (!now) {
            update({ connected: false, deviceName: '', tv: NO_TV });
            return;
        }
        now.addMessageListener(NAMESPACE, onMessage);
        const device = now.getCastDevice();
        update({ connected: true, deviceName: (device && device.friendlyName) || 'the TV' });
        now.sendMessage(NAMESPACE, { type: 'status' }).catch(() => {});
    };
    context.addEventListener(framework.CastContextEventType.CAST_STATE_CHANGED, showState);
    context.addEventListener(framework.CastContextEventType.SESSION_STATE_CHANGED, (event) => {
        const S = framework.SessionState;
        if (event.sessionState === S.SESSION_STARTED || event.sessionState === S.SESSION_RESUMED) {
            attach(context.getCurrentSession());
        } else if (event.sessionState === S.SESSION_ENDED) {
            attach(null);
        }
    });
    update({ canCast: true });
    showState();
    attach(context.getCurrentSession());
    return {
        send: (message) => (session ? session.sendMessage(NAMESPACE, message).catch(() => {}) : Promise.resolve()),
        // Chrome's error codes, like 'receiver_unavailable' or 'timeout' ('cancel' is the list being closed)
        request: () => context.requestSession().then(() => null, (error) => (error === 'cancel' ? null : String(error))),
        stop: () => context.endCurrentSession(true),
    };
}

// MARK: The pretend TV (localStorage.gtCastTest = '1')

/**
 * The TV's page in a small frame in the corner, in its test mode, talking over postMessage. A real cast carries on
 * when this page reloads (the move to the join page does that), so the pretend TV comes back after a reload too,
 * showing the same page again (sessionStorage remembers it).
 */
function pretendTV() {
    const MEMORY = 'gtPretendTV';
    let frame = null;
    const remember = (page) => {
        try {
            sessionStorage.setItem(MEMORY, JSON.stringify({ page }));
        } catch { /* storage is off */ }
    };
    const recall = () => {
        try {
            return JSON.parse(sessionStorage.getItem(MEMORY) || 'null');
        } catch {
            return null;
        }
    };
    const post = (message) => {
        if (frame && frame.contentWindow) frame.contentWindow.postMessage({ gtCastToTV: message }, window.location.origin);
    };
    window.addEventListener('message', (event) => {
        if (!frame || event.source !== frame.contentWindow || !event.data || !event.data.gtCastFromTV) return;
        const message = event.data.gtCastFromTV;
        if (message.type === 'status') remember(message.showing === 'game' ? message.page : null);
        received(message);
    });
    const open = (page) => new Promise((resolve) => {
        update({ connecting: true });
        frame = document.createElement('iframe');
        frame.src = '/cast/receiver.html?test';
        frame.title = 'Pretend TV';
        Object.assign(frame.style, {
            position: 'fixed', right: '12px', bottom: '12px', width: 'min(384px, 70vw)', aspectRatio: '16 / 9', height: 'auto', border: '3px solid #111',
            borderRadius: '8px', boxShadow: '0 8px 30px rgba(0,0,0,0.5)', zIndex: '30000', pointerEvents: 'none', background: '#1F266B',
        });
        frame.addEventListener('load', () => {
            update({ connecting: false, connected: true, deviceName: 'Pretend TV' });
            if (page) post({ type: 'show', path: page });
            post({ type: 'status' });
            resolve(null);
        }, { once: true });
        document.body.appendChild(frame);
    });
    const memory = recall();
    update({ canCast: true });
    if (memory) {
        update({ available: true });
        open(memory.page);
    } else {
        // Like Chrome, it takes a few seconds to say there's a TV
        setTimeout(() => update({ available: true }), 4000);
    }
    return {
        send: (message) => {
            if (message.type === 'show') remember(message.path);
            post(message);
            return Promise.resolve();
        },
        request: () => (frame ? Promise.resolve(null) : open(null)),
        stop: () => {
            if (frame) frame.remove();
            frame = null;
            try {
                sessionStorage.removeItem(MEMORY);
            } catch { /* storage is off */ }
            update({ connected: false, connecting: false, deviceName: '', tv: NO_TV });
        },
    };
}
