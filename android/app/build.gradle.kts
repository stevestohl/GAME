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

    // 🔑 The release key, which signs every copy given out (friends' copies, and later Google Play's upload key). It
    // lives outside the repo, and its password is only in this Mac's Keychain: the release build takes it from
    // GT_RELEASE_STORE_PASSWORD (README: "A release build to share"). Without it, a release build comes out unsigned.
    val releaseStore = file(
        providers.environmentVariable("GT_RELEASE_STORE").orNull
            ?: "${System.getProperty("user.home")}/Documents/GameTemple-keys/android-release.jks",
    )
    val releasePassword = providers.environmentVariable("GT_RELEASE_STORE_PASSWORD").orNull
    signingConfigs {
        create("release") {
            storeFile = releaseStore
            storePassword = releasePassword
            keyAlias = "gametemple"
            keyPassword = releasePassword
        }
    }

    buildTypes {
        release {
            if (releasePassword != null && releaseStore.exists()) signingConfig = signingConfigs.getByName("release")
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
