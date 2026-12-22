package ir.diacooapp

import android.content.Context
import android.net.NetworkCapabilities
import android.net.NetworkRequest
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
        val outbox = Outbox.get(applicationContext)
        val finished = OutboxUploader(outbox, Constants.WEB_APP_URL).uploadAll()
        if (!MainActivity.isVisible) {
            outbox.entries().find { it.rejected || outbox.token(it.userId) == null }
                ?.let { NotificationHelper.showUploadProblem(applicationContext, it.language) }
        }
        return if (finished) Result.success() else Result.retry()
    }

    companion object {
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
