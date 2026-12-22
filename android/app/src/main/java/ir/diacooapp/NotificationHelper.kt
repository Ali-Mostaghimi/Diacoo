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
        manager.createNotificationChannels(channels)
    }

    fun showNotification(context: Context, payload: AlarmPayload) {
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

        val notification = NotificationCompat.Builder(context, channelId(payload.type))
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(ContextCompat.getColor(context, R.color.diacoo_green))
            .setContentTitle(payload.title)
            .setContentText(payload.body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            // Before Android 8; later versions use the channel's sound.
            .setSound(reminderSound(context))
            .setDefaults(NotificationCompat.DEFAULT_VIBRATE or NotificationCompat.DEFAULT_LIGHTS)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        NotificationManagerCompat.from(context).notify(payload.id.hashCode(), notification)
    }
}
