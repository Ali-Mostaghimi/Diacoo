package ir.diacooapp

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequest
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/** Sends waiting entries in the background, also after the app is closed or the phone restarts. */
class UploadWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        if (!waitForNetwork()) return Result.retry()
        val outbox = Outbox.get(applicationContext)
        val finished = OutboxUploader(outbox, Constants.WEB_APP_URL).uploadAll()
        if (!MainActivity.isVisible) {
            outbox.entries().find { it.rejected || outbox.token(it.userId) == null }
                ?.let { NotificationHelper.showUploadProblem(applicationContext, it.language) }
        }
        return if (finished) Result.success() else Result.retry()
    }

    /**
     * Since Android 15 an app in the background has no network until the system starts its job.
     * WorkManager can start the work a little earlier, inside the app's own process, so wait
     * for the job to open the network instead of failing and losing a minute or more.
     */
    private fun waitForNetwork(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return true
        val connectivity = applicationContext.getSystemService(ConnectivityManager::class.java)
        repeat(NETWORK_WAIT_SECONDS) {
            // Null while the network is closed to this app, even when the phone is online.
            if (connectivity.activeNetwork != null) return true
            if (isStopped) return false
            Thread.sleep(1_000)
        }
        return false
    }

    companion object {
        private const val NETWORK_WAIT_SECONDS = 180
        const val WORK_NAME = "diacoo-outbox"

        fun startIfNeeded(context: Context) {
            if (Outbox.get(context).sendable().isNotEmpty()) start(context)
        }

        /** Tries now, or as soon as there is a network, and then again until everything is sent. */
        fun start(context: Context, delaySeconds: Long = 0) {
            // Any network with internet access, VPNs included. NetworkType.CONNECTED alone also
            // waits for Android's own check against Google, which fails where Google is filtered.
            val network = NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .removeCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
                .build()
            val request = OneTimeWorkRequest.Builder(UploadWorker::class.java)
                .setConstraints(
                    Constraints.Builder().setRequiredNetworkRequest(network, NetworkType.CONNECTED).build()
                )
                .setInitialDelay(delaySeconds, TimeUnit.SECONDS)
                .setBackoffCriteria(BackoffPolicy.LINEAR, 1, TimeUnit.MINUTES)
                .build()
            // Replacing skips the wait before the next retry. An upload that is already
            // running finishes first, because OutboxUploader handles one pass at a time.
            WorkManager.getInstance(context).enqueueUniqueWork(WORK_NAME, ExistingWorkPolicy.REPLACE, request)
        }
    }
}
