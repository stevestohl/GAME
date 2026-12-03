/** 📱 True when the site is running inside the Game Temple iPhone app (it adds its name to the browser's user agent) */
export const isInApp = typeof navigator !== 'undefined' && /GameTempleApp/.test(navigator.userAgent);
