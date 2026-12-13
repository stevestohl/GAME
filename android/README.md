# Game Temple for Android

The Android version of the iPhone app in `ios/GameTempleCast`: the phone runs game-temple.org in a web view,
and the TV gets its own screen instead of a copy of the phone's. Starting a cast game sends its TV page to the TV
and the phone to the join page.

The TV's buttons sit at the right end of the site's nav bar, with the site's 🚩 flag moved left to make room:

- **📺 The TV**: lists every TV the phone can go to, Chromecasts and Google TVs as they turn up and "Roku/Other…"
  (Samsung's Smart View, on Samsung phones). While one is connected it turns gold and offers Stop casting, or for
  Smart View, Smart View's own settings (the same panel as Samsung's floating Smart View button, Disconnect included).
- **☰ The game's controls**, while a TV is connected: the buttons on the TV's screen (Play Again, Home…), Pause,
  and a sound check. Nobody can touch a TV, so they're tapped from here.
- **⏸️** beside them during a round, gold with ▶️ while the game is paused.

While Smart View is on, Samsung puts its own floating Smart View button (› and ▶) in the screen's top right corner,
over the nav bar's right end. The app can't move it, so its buttons move left of it, and the nav drops the words
"Game Temple" to make room.

**📺 Play on TV** (`ConnectTVView.kt`, like the iPhone app's `ConnectTVViewController.swift`): starting a cast game
with no TV connected covers the phone with the ways to connect one, instead of the game's TV page and its "Rotate
Your Device" (the website's way, mirroring a phone held sideways). It lists the Chromecasts and Google TVs as they
turn up (one tap casts) and Roku/Other (Smart View), waits, says "Connected!" when the TV comes on, and the game
moves over by itself. "No TV? Show the game on this phone" goes back to the website's way for that game, and so
does ◀ Back, which also leaves the game page. A TV that goes away mid-game brings the guide back with the game.

The TV is either:

- **A second screen**: a Samsung phone's Smart View (Miracast over Wi-Fi Direct, to a Roku or a Samsung TV), or a
  cable. The phone draws the TV's page and sends it as video, so it's only as sharp as the link. The app can open
  Smart View's own list of TVs, but only Smart View can connect or disconnect one.
- **A Chromecast or Google TV**: the TV runs Game Temple's receiver page, `public/cast/receiver.html`, the same one
  the website casts to, and draws the game itself. The game carries on if the phone sleeps or the app closes, and
  opening the app again picks the cast back up (a phone on Home goes back to the game's join page). While casting,
  a second screen waits its turn.

| Android | iPhone app |
|---|---|
| `PhoneActivity.kt`: the phone's screen, its TV buttons, and watching for a TV | `PhoneViewController.swift` |
| `NavMenu.kt`: the 📺 and ☰ menus, drawn like the website's | |
| `ConnectTVView.kt`: "Play on TV", when a game starts with no TV | `ConnectTVViewController.swift` |
| `TV.kt`: what the coordinator and the TV buttons need from a TV, whichever kind | |
| `TVScreen.kt`: a second screen's TV (an Android `Presentation`) | `TVViewController.swift` |
| `CastTV.kt`: a Chromecast's TV, worked over the receiver page's channel | the website's `src/cast/castSender.js` |
| `CastOptionsProvider.kt`: which Cast app to start (named in the manifest) | |
| `CastCoordinator.kt`: what each screen shows | `CastCoordinator.swift` |
| `Site.kt`: the site's address, the web views and their scripts | `WebViews.swift` |

Not ported yet: the no-internet screen on the phone, and the colours under the page at the bottom of the phone.

- App ID `org.gametemple.cast`, the same as the iPhone app. It can't change once the app is on Google Play.
- Kotlin, built with Gradle (the wrapper is here), the Android Gradle plugin 9.5 with its built-in Kotlin.
- Made for Android 16 (`targetSdk 36`), runs on Android 8 and later (`minSdk 26`), built against Android 17 (`compileSdk 37`).
- Google Cast is `play-services-cast-framework` 22.3.1: 23.0.0 needs a newer Kotlin than the Android Gradle
  plugin's built-in one. The app lists the TVs itself (MediaRouter), not with Google's cast button and dialog.

## Casting to a Chromecast

The Cast app is "Game Temple" (`4EC063B0`) in the Google Cast SDK Developer Console, with the channel
`urn:x-cast:org.gametemple.cast`. It was published on 2026-12-12, so any Chromecast, Google TV or TV with
Chromecast built-in on the same Wi-Fi can run it. The console wouldn't publish it without at least one sender, so
it lists the website (Chrome, https://game-temple.org); add the app's Google Play listing there once it has one.
A TV's page always comes from game-temple.org, even in a debug build pointed at the Mac, so a change to the
receiver page or a game's TV page needs uploading to iFastNet before a Chromecast shows it.

## Build and run

Needs Java 21 and the Android SDK. This Mac has them from Homebrew; `local.properties` (not committed)
points at the SDK. Android Studio can open this `android` folder as a project too.

```bash
cd android
JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./gradlew assembleDebug
```

Install on the emulator (`CouchCast_Pixel`) or a phone with USB debugging on:

```bash
ADB=/opt/homebrew/share/android-commandlinetools/platform-tools/adb
$ADB install -r app/build/outputs/apk/debug/app-debug.apk
```

### A release build to share

Friends and family can install the app from a file (an APK) until it's on Google Play. A release build is shrunk
(about 1 MB) and signed with the app's own key, the one Google Play will take later too, so their copies can be
updated by any later release (a debug build is signed with this Mac's throwaway debug key instead).

```bash
cd android
GT_RELEASE_STORE_PASSWORD="$(security find-generic-password -s 'Game Temple Android release key' -w)" JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./gradlew assembleRelease
cp app/build/outputs/apk/release/app-release.apk dist/GameTemple-beta.apk
```

- The key is `~/Documents/GameTemple-keys/android-release.jks` (alias `gametemple`), never in the repo. Its
  password is only in this Mac's Keychain, as "Game Temple Android release key". **Back up both**: without the
  key, nobody's copy can be updated, and Google Play needs it as the upload key.
- Each new release for friends needs a higher `versionCode` in `app/build.gradle.kts`, or Android won't update it.
- A phone with a debug build has to uninstall it before a release build will install (different keys), and the
  other way round. That clears the app's saved data (the remembered name and avatar).
- Friends tap the file, allow their browser or Files app to "install unknown apps" once, and may see a Play
  Protect check for an app it hasn't seen before.
- Their Chromecasts, Google TVs and TVs with Chromecast built-in show up in 📺, since the Cast app is published.
  Smart View to a Roku works from Samsung phones.

### Against the test server on this Mac

Debug builds take the site's address for one launch, like the iPhone app's `-GTBaseURL`:

```bash
$ADB reverse tcp:5005 tcp:5005
$ADB shell am start -S -n org.gametemple.cast/.PhoneActivity --es GTBaseURL http://localhost:5005
```

Add `--es GTStartPath "/couchcast?room=TEST&role=caster"` to go to another page a moment after Home.

Chrome on the Mac can look inside a debug build's pages (the phone's and the TV's) at `chrome://inspect`.
The app's own log lines: `$ADB logcat -s GameTemple`.

### A pretend TV on the emulator

Android's "simulate secondary displays" adds a 1920×1080 TV in a window over the emulator's screen. The app
treats it like a real TV:

```bash
$ADB shell settings put global overlay_display_devices 1920x1080/320
```

Unplug it again with `'""'` in place of `1920x1080/320`. If the emulator's screen has gone to sleep, wake it first
(`$ADB shell input keyevent KEYCODE_WAKEUP`): a launch with the screen off stalled once.
