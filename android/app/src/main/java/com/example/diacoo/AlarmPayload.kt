package com.example.diacoo

import org.json.JSONArray
import org.json.JSONObject

data class AlarmPayload(
    val id: String,
    val triggerEpochMs: Long,
    val type: String,
    val title: String,
    val body: String,
    val tag: String? = null,
    val route: String? = null,
    val overrideScope: String? = null
) {
    fun resolvedRoute(): String {
        if (!route.isNullOrBlank()) {
            return route
        }

        return when (type) {
            "glucose" -> {
                val suffix = if (tag.isNullOrBlank()) "" else "?tag=$tag"
                "#/log/glucose$suffix"
            }
            "meal" -> "#/log/meal"
            "insulin" -> "#/log/insulin"
            "activity" -> "#/log/activity"
            "stress" -> "#/log/stress"
            else -> "#/dashboard"
        }
    }

    fun toJson(): JSONObject {
        return JSONObject()
            .put("id", id)
            .put("triggerEpochMs", triggerEpochMs)
            .put("type", type)
            .put("title", title)
            .put("body", body)
            .put("tag", tag)
            .put("route", route)
            .put("overrideScope", overrideScope)
    }

    companion object {
        fun fromJsonString(rawJson: String): List<AlarmPayload> {
            val trimmed = rawJson.trim()
            if (trimmed.startsWith("[")) {
                val jsonArray = JSONArray(trimmed)
                return List(jsonArray.length()) { index ->
                    fromJsonObject(jsonArray.getJSONObject(index))
                }
            }
            return listOf(fromJsonObject(JSONObject(trimmed)))
        }

        fun fromJsonObject(jsonObject: JSONObject): AlarmPayload {
            return AlarmPayload(
                id = jsonObject.getString("id"),
                triggerEpochMs = jsonObject.getLong("triggerEpochMs"),
                type = jsonObject.optString("type", "general"),
                title = jsonObject.optString("title", "Diacoo"),
                body = jsonObject.optString("body", ""),
                tag = jsonObject.optString("tag").ifBlank { null },
                route = jsonObject.optString("route").ifBlank { null },
                overrideScope = jsonObject.optString("overrideScope").ifBlank { null }
            )
        }
    }
}
