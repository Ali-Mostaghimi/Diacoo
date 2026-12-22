package ir.diacooapp

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import androidx.work.Constraints
import androidx.work.NetworkType

/** What the background workers need to know about the network. */
object BackgroundNetwork {
    private const val WAIT_SECONDS = 180

    /**
     * Any network with internet access, VPNs included. NetworkType.CONNECTED alone also
     * waits for Android's own check against Google, which fails where Google is filtered.
     */
    fun constraints(): Constraints {
        val network = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .removeCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
            .build()
        return Constraints.Builder().setRequiredNetworkRequest(network, NetworkType.CONNECTED).build()
    }

    /**
     * Since Android 15 an app in the background has no network until the system starts its job.
     * WorkManager can start the work a little earlier, inside the app's own process, so wait
     * for the job to open the network instead of failing and losing a minute or more.
     */
    fun waitUntilOpen(context: Context, isStopped: () -> Boolean): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return true
        val connectivity = context.getSystemService(ConnectivityManager::class.java)
        repeat(WAIT_SECONDS) {
            // Null while the network is closed to this app, even when the phone is online.
            if (connectivity.activeNetwork != null) return true
            if (isStopped()) return false
            Thread.sleep(1_000)
        }
        return false
    }
}
