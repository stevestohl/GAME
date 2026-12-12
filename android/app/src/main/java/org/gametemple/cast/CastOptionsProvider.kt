package org.gametemple.cast

import android.content.Context
import com.google.android.gms.cast.framework.CastOptions
import com.google.android.gms.cast.framework.OptionsProvider
import com.google.android.gms.cast.framework.SessionProvider
import com.google.android.gms.cast.framework.media.CastMediaOptions

/**
 * 📺 Google Cast's settings for the app (named in AndroidManifest.xml). The TV runs Game Temple's own receiver page,
 * public/cast/receiver.html: the Cast app "Game Temple" in the Google Cast SDK Developer Console, the same one the
 * website casts to. While that app is unpublished, only TVs registered there as test devices show up.
 */
class CastOptionsProvider : OptionsProvider {
    override fun getCastOptions(context: Context): CastOptions = CastOptions.Builder()
        .setReceiverApplicationId(CastTV.APP_ID)
        // Not a video player: no media notification or lock-screen controls
        .setCastMediaOptions(
            CastMediaOptions.Builder()
                .setNotificationOptions(null)
                .setMediaSessionEnabled(false)
                .build(),
        )
        // "Stop casting" closes the game on the TV too, as it does from the website
        .setStopReceiverApplicationWhenEndingSession(true)
        .build()

    override fun getAdditionalSessionProviders(context: Context): List<SessionProvider>? = null
}
