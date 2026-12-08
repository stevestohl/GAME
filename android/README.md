# Game Temple for Android

The Android version of the iPhone app in `ios/GameTempleCast`: the phone runs game-temple.org in a web view,
and a TV connected as a second screen (a Samsung phone's Smart View, for example) gets its own screen instead of
a copy of the phone's. Starting a cast game sends its TV page to the TV and the phone to the join page, and the
phone gets a ☰ TV remote and a ⏸️ Pause button. Google Cast comes later.

| Android | iPhone app |
|---|---|
| `PhoneActivity.kt`: the phone's screen, its TV buttons, and watching for a TV | `PhoneViewController.swift` |
| `TVScreen.kt`: the TV's screen (an Android `Presentation`) | `TVViewController.swift` |
| `CastCoordinator.kt`: what each screen shows | `CastCoordinator.swift` |
| `Site.kt`: the site's address, the web views and their scripts | `WebViews.swift` |

Not ported yet: the "Play on TV" guide when a game starts without a TV, the no-internet screen on the phone,
and the colours under the page at the bottom of the phone.

- App ID `org.gametemple.cast`, the same as the iPhone app. It can't change once the app is on Google Play.
- Kotlin, built with Gradle (the wrapper is here), the Android Gradle plugin 9.5 with its built-in Kotlin.
- Made for Android 16 (`targetSdk 36`), runs on Android 8 and later (`minSdk 26`), built against Android 17 (`compileSdk 37`).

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
