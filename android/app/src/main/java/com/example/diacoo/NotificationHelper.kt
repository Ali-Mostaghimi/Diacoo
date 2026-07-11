package com.example.diacoo

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

object NotificationHelper {
    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return
        }

        val channels = listOf(
            NotificationChannel("glucose", "Glucose reminders", NotificationManager.IMPORTANCE_HIGH),
            NotificationChannel("insulin", "Insulin reminders", NotificationManager.IMPORTANCE_HIGH),
            NotificationChannel("meal", "Meal reminders", NotificationManager.IMPORTANCE_DEFAULT),
            NotificationChannel("stress", "Stress reminders", NotificationManager.IMPORTANCE_DEFAULT),
            NotificationChannel("activity", "Activity reminders", NotificationManager.IMPORTANCE_DEFAULT),
            NotificationChannel("general", "General reminders", NotificationManager.IMPORTANCE_DEFAULT)
        )

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.createNotificationChannels(channels)
    }

    fun showNotification(context: Context, payload: AlarmPayload) {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(MainActivity.EXTRA_ROUTE, payload.resolvedRoute())
        }

        val pendingIntent = PendingIntent.getActivity(
            context,
            payload.id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, payload.type.ifBlank { "general" })
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(payload.title)
            .setContentText(payload.body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        NotificationManagerCompat.from(context).notify(payload.id.hashCode(), notification)
    }
}
