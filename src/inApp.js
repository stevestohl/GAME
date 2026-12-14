/** 📱 True when the site is running inside a Game Temple app, iPhone or Android (each adds its name to the browser's user agent) */
export const isInApp = typeof navigator !== 'undefined' && /GameTempleApp/.test(navigator.userAgent);
/** 🤖 Just the Android app */
export const isInAndroidApp = isInApp && /Android/i.test(navigator.userAgent);

/**
 * 📺 True when this page is a game's TV screen inside the Cast receiver (public/cast/receiver.html), the page a Chromecast
 * or Google TV runs when a phone casts to it (or the website's pretend TV, which shows that same page in a frame).
 * A TV's graphics chip is much weaker than a phone's (the .gt-cast-tv styles in cards.css), and the receiver keeps the
 * TV switched on by itself (useWakeLock.js).
 */
export const isOnCastTV = (() => {
    try {
        return typeof window !== 'undefined' && window.parent !== window && window.parent.location.pathname === '/cast/receiver.html';
    } catch {
        return false;   // in a frame on someone else's page
    }
})();
