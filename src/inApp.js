/** 📱 True when the site is running inside a Game Temple app, iPhone or Android (each adds its name to the browser's user agent) */
export const isInApp = typeof navigator !== 'undefined' && /GameTempleApp/.test(navigator.userAgent);
/** 🤖 Just the Android app */
export const isInAndroidApp = isInApp && /Android/i.test(navigator.userAgent);
