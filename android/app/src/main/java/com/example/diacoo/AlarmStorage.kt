package com.example.diacoo

import android.content.Context
import org.json.JSONArray

object AlarmStorage {
    private const val PREFS_NAME = "diacoo_alarm_store"
    private const val KEY_ALARMS = "alarms"

    fun save(context: Context, payload: AlarmPayload) {
        val alarms = all(context).filterNot { it.id == payload.id }.toMutableList()
        alarms.add(payload)
        persist(context, alarms)
    }

    fun remove(context: Context, alarmId: String) {
        persist(context, all(context).filterNot { it.id == alarmId })
    }

    fun all(context: Context): List<AlarmPayload> {
        val rawValue = context
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_ALARMS, "[]")
            ?: "[]"

        val jsonArray = JSONArray(rawValue)
        return List(jsonArray.length()) { index ->
            AlarmPayload.fromJsonObject(jsonArray.getJSONObject(index))
        }
    }

    private fun persist(context: Context, alarms: List<AlarmPayload>) {
        val jsonArray = JSONArray()
        alarms.forEach { alarm -> jsonArray.put(alarm.toJson()) }

        context
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_ALARMS, jsonArray.toString())
            .apply()
    }
}
