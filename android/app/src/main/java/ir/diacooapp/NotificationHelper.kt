package ir.diacooapp

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

object NotificationHelper {
    const val UPLOAD_PROBLEM_ID = "upload_problem"
    const val UPDATE_ID = "app_update"
    private const val UPDATE_CHANNEL = "updates"

    // Android fixes a channel's sound when it is created, so changing the sound
    // needs new channel ids. Bump the suffix whenever these settings change.
    private const val CHANNEL_SUFFIX = "_v2"
    private val channelNames = linkedMapOf(
        "glucose" to "Glucose reminders",
        "insulin" to "Insulin reminders",
        "meal" to "Meal reminders",
        "stress" to "Stress reminders",
        "activity" to "Activity reminders",
        "general" to "General reminders"
    )

    fun channelId(type: String): String =
        (if (type in channelNames) type else "general") + CHANNEL_SUFFIX

    /** res/raw/diacoo_reminder. By name, because resource ids change between builds. */
    fun reminderSound(context: Context): Uri =
        Uri.parse("android.resource://${context.packageName}/raw/diacoo_reminder")

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return
        }

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val audio = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val channels = channelNames.map { (type, name) ->
            // The channels of earlier versions, which used the phone's default sound.
            manager.deleteNotificationChannel(type)
            NotificationChannel(channelId(type), name, NotificationManager.IMPORTANCE_HIGH).apply {
                setSound(reminderSound(context), audio)
                enableVibration(true)
            }
        }
        // Not a reminder, so it keeps the phone's own notification sound.
        val updates = NotificationChannel(UPDATE_CHANNEL, "App updates", NotificationManager.IMPORTANCE_DEFAULT)
        manager.createNotificationChannels(channels + updates)
    }

    fun showNotification(context: Context, payload: AlarmPayload) {
        val builder = reminder(context, payload)
        if (payload.quickLog != null) QuickLog.start(payload).addQuestion(context, builder)
        NotificationManagerCompat.from(context).notify(payload.id.hashCode(), builder.build())
    }

    /** Updates a reminder that is being answered, without sounding again. */
    fun showQuickLog(context: Context, quickLog: QuickLog, content: (NotificationCompat.Builder) -> Unit) {
        val builder = reminder(context, quickLog.payload).setOnlyAlertOnce(true).setSilent(true)
        content(builder)
        NotificationManagerCompat.from(context).notify(quickLog.payload.id.hashCode(), builder.build())
    }

    fun cancel(context: Context, alarmId: String) {
        NotificationManagerCompat.from(context).cancel(alarmId.hashCode())
    }

    /** Someone who only answers reminders would not see the app's own list of unsent entries. */
    fun showUploadProblem(context: Context, language: String) {
        val persian = language == "fa"
        val payload = AlarmPayload(
            id = UPLOAD_PROBLEM_ID,
            triggerEpochMs = 0,
            type = "general",
            title = if (persian) "بعضی ثبت‌ها هنوز ارسال نشده" else "Some entries are not sent yet",
            body = if (persian) "برای ارسال، دیاکو را باز کن." else "Open Diacoo to send them."
        )
        showNotification(context, payload)
    }

    /** The update is already downloaded; tapping opens the installation. */
    fun showUpdate(context: Context, persian: Boolean) {
        ensureChannels(context)
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(Constants.EXTRA_INSTALL_UPDATE, true)
        }
        val install = PendingIntent.getActivity(
            context,
            UPDATE_ID.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val notification = NotificationCompat.Builder(context, UPDATE_CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(ContextCompat.getColor(context, R.color.diacoo_green))
            .setContentTitle(if (persian) "نسخه‌ی جدید دیاکو آماده است" else "A new version of Diacoo is ready")
            .setContentText(if (persian) "برای نصب، اینجا بزن." else "Tap to install it.")
            .setGroup(UPDATE_ID)
            .setAutoCancel(true)
            .setContentIntent(install)
            .addAction(0, if (persian) "نصب" else "Install", install)
            .build()
        NotificationManagerCompat.from(context).notify(UPDATE_ID.hashCode(), notification)
    }

    private fun reminder(context: Context, payload: AlarmPayload): NotificationCompat.Builder {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(Constants.EXTRA_ROUTE, payload.resolvedRoute())
        }

        val pendingIntent = PendingIntent.getActivity(
            context,
            payload.id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(context, channelId(payload.type))
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(ContextCompat.getColor(context, R.color.diacoo_green))
            .setContentTitle(payload.title)
            .setContentText(payload.body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            // Before Android 8; later versions use the channel's sound.
            .setSound(reminderSound(context))
            .setDefaults(NotificationCompat.DEFAULT_VIBRATE or NotificationCompat.DEFAULT_LIGHTS)
            // Keeps reminders apart, with their buttons in view. Android 16 may still group them.
            .setGroup(payload.id)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
    }
}
