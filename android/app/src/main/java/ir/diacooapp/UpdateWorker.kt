package ir.diacooapp

import android.content.Context
import android.util.Log
import androidx.work.BackoffPolicy
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequest
import androidx.work.PeriodicWorkRequest
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.io.IOException
import java.util.concurrent.TimeUnit

/** Looks for a new version of the app, downloads it and tells the user it is ready. */
class UpdateWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        if (!BackgroundNetwork.waitUntilOpen(applicationContext) { isStopped }) return Result.retry()
        try {
            AppUpdate.download(applicationContext, BuildConfig.UPDATE_URL)
        } catch (error: IOException) {
            Log.w("Diacoo", "Could not get the update", error)
            return Result.retry()
        }
        if (!MainActivity.offerUpdateIfVisible()) AppUpdate.notifyIfDue(applicationContext)
        return Result.success()
    }

    companion object {
        const val PERIODIC_NAME = "diacoo-update"
        const val NOW_NAME = "diacoo-update-now"
        private val RECENT_MS = TimeUnit.HOURS.toMillis(1)

        /** Checks a few times a day, also while the app is closed, and when the app is opened. */
        fun schedule(context: Context) {
            if (!AppUpdate.isSupported()) return
            val manager = WorkManager.getInstance(context)
            val periodic = PeriodicWorkRequest.Builder(UpdateWorker::class.java, 6, TimeUnit.HOURS)
                .setConstraints(BackgroundNetwork.constraints())
                .setInitialDelay(6, TimeUnit.HOURS)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 5, TimeUnit.MINUTES)
                .build()
            manager.enqueueUniquePeriodicWork(PERIODIC_NAME, ExistingPeriodicWorkPolicy.KEEP, periodic)

            if (AppUpdate.checkedRecently(context, RECENT_MS)) return
            val now = OneTimeWorkRequest.Builder(UpdateWorker::class.java)
                .setConstraints(BackgroundNetwork.constraints())
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 1, TimeUnit.MINUTES)
                .build()
            manager.enqueueUniqueWork(NOW_NAME, ExistingWorkPolicy.REPLACE, now)
        }
    }
}
