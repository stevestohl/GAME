# Game Temple for Android

The Android version of the iPhone app in `ios/GameTempleCast`: the phone runs game-temple.org in a web view.
Next comes the TV's own screen (a Samsung phone's Smart View to the TV, using Android's `Presentation`),
ported from the iPhone app's CastCoordinator and TVViewController. Google Cast comes after that.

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

Chrome on the Mac can look inside a debug build's page at `chrome://inspect`.
