# Google Cast finds the app's options by the class name in AndroidManifest.xml, so the shrinker must keep it
-keep class org.gametemple.cast.CastOptionsProvider { *; }
