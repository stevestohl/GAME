// 📱 A random ID this phone makes for itself the first time it plays. It says nothing about who you are.
// It's how a removed player's phone is kept out of a room, and how a blocked phone is kept out of the games
// (sockets/safety.js on the server). It's never shown to other players.
let fallback = null;   // private windows can refuse to save anything

export function getDeviceId() {
    try {
        let id = localStorage.getItem('gtDeviceId');
        if (!id) {
            id = crypto.randomUUID();
            localStorage.setItem('gtDeviceId', id);
        }
        return id;
    } catch {
        fallback = fallback || `temp-${Math.random().toString(36).slice(2)}${Date.now()}`;
        return fallback;
    }
}
