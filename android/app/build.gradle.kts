plugins {
    alias(libs.plugins.android.application)
}

android {
    namespace = "org.gametemple.cast"
    // The newest SDK to build against (the AndroidX libraries need it); targetSdk below is the Android the app is made for
    compileSdk = 37

    defaultConfig {
        // The same ID as the iPhone app. Once the app is on Google Play this can never change.
        applicationId = "org.gametemple.cast"
        minSdk = 26
        targetSdk = 36
        // Every upload to Google Play needs a higher versionCode
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation(libs.androidx.activity)
    implementation(libs.androidx.core)
    implementation(libs.androidx.webkit)
    // 📺 Google Cast: finding Chromecasts and Google TVs (MediaRouter), and the channel to the TV's page (CastTV.kt)
    implementation(libs.cast.framework)
    implementation(libs.androidx.mediarouter)
}
