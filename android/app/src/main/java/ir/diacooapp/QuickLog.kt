package ir.diacooapp

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.RemoteInput
import java.math.BigDecimal
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

/**
 * Logging from inside a reminder, without opening the app. The web app sends
 * the questions with each reminder (see quickLog.ts), already translated: a
 * number is typed into the notification and a choice is a row of buttons. The
 * answers become an [Outbox] entry, like one saved in the app.
 *
 * Everything known so far travels in [state], inside the buttons' intents,
 * because the app may not be running between two taps.
 */
class QuickLog private constructor(private val state: JSONObject) {
    val payload = AlarmPayload.fromJsonObject(state.getJSONObject("alarm"))
    private val form = payload.quickLog!!
    private val steps = form.getJSONArray("steps")
    private val answers = state.getJSONArray("answers")
    private val labels = state.getJSONArray("labels")
    private val language = form.optString("language", "fa")

    private val finished get() = answers.length() >= steps.length()
    private val step: JSONObject get() = steps.getJSONObject(answers.length())

    /** Adds the current question's prompt, input and buttons to the reminder. */
    fun addQuestion(context: Context, builder: NotificationCompat.Builder, problem: String? = null) {
        val prompt = problem ?: step.getString("prompt")
        val text = if (labels.length() > 0) "${summary()} · $prompt" else if (problem != null) prompt else payload.body
        builder.setContentText(text)

        if (step.getString("input") == "choice") {
            val view = choiceView(context, if (labels.length() > 0) text else prompt)
            builder.setCustomBigContentView(view).setCustomHeadsUpContentView(view)
                .setStyle(NotificationCompat.DecoratedCustomViewStyle())
            return
        }

        step.optJSONObject("suggestion")?.let { suggestion ->
            val tap = intent(context, ACTION_ANSWER, suggestion.get("value").toString())
            builder.addAction(0, suggestion.getString("label"), tap)
        }
        // Typing into a notification needs Android 7; before that, tapping opens the form.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            val input = RemoteInput.Builder(KEY_TEXT).setLabel(step.getString("prompt")).build()
            builder.addAction(
                NotificationCompat.Action.Builder(0, step.getString("action"), intent(context, ACTION_ANSWER, null))
                    .addRemoteInput(input)
                    .setAllowGeneratedReplies(false)
                    .build()
            )
        }
    }

    private fun choiceView(context: Context, prompt: String): RemoteViews {
        val view = RemoteViews(context.packageName, R.layout.notification_choices)
        view.setTextViewText(R.id.prompt, prompt)
        val options = step.getJSONArray("options")
        CHOICE_IDS.forEachIndexed { index, id ->
            if (index >= options.length()) {
                view.setViewVisibility(id, View.GONE)
                return@forEachIndexed
            }
            val option = options.getJSONObject(index)
            val label = option.getString("label")
            view.setTextViewText(id, option.optString("icon").let { if (it.isEmpty()) label else "$it\n$label" })
            view.setContentDescription(id, label)
            view.setOnClickPendingIntent(id, intent(context, ACTION_ANSWER, option.get("value").toString()))
        }
        return view
    }

    /** Takes an answer and shows the next question, the reason it is wrong, or the result. */
    fun answer(context: Context, raw: String) {
        if (finished) return
        val accepted = parse(step, raw)
        if (accepted == null) {
            NotificationHelper.showQuickLog(context, this) { addQuestion(context, it, step.optString("invalid")) }
            return
        }
        val (value, label) = accepted
        val format = step.optString("format", "{value}")
        answers.put(value)
        labels.put(format.replace("{value}", label))

        if (!finished) {
            NotificationHelper.showQuickLog(context, this) { addQuestion(context, it) }
            return
        }
        val stored = runCatching { save(context) }.isSuccess
        NotificationHelper.showQuickLog(context, this) {
            if (stored) {
                it.setContentTitle("✓ ${text("saved")}: ${summary()}").setContentText(text("sending"))
                    .addAction(0, text("undo"), intent(context, ACTION_UNDO, null))
                    .setTimeoutAfter(CONFIRMATION_MS)
            } else {
                it.setContentText(text("failed"))
            }
        }
    }

    /** Takes the entry back and asks again, unless it is already on its way to the server. */
    fun undo(context: Context) {
        if (Outbox.get(context).withdraw(state.getString("clientId"))) {
            NativeEventBridge.dispatch("outboxChanged", """{"change":"withdrawn"}""")
            NotificationHelper.showQuickLog(context, start(payload)) { start(payload).addQuestion(context, it) }
        } else {
            NotificationHelper.showQuickLog(context, this) {
                it.setContentTitle("✓ ${text("saved")}: ${summary()}").setContentText(text("tooLate"))
            }
        }
    }

    private fun save(context: Context) {
        val fields = JSONObject(form.getJSONObject("fields").toString())
        for (index in 0 until steps.length()) {
            fields.put(steps.getJSONObject(index).getString("name"), answers.get(index))
        }
        // An activity is logged when it is over, but its time is when it started.
        val minutesBefore = form.optString("minutesBefore").let { if (it.isEmpty()) 0L else fields.getLong(it) }
        var at = System.currentTimeMillis() - minutesBefore * 60_000
        // A meal reminder comes shortly before the meal. Answered right away, the entry gets the meal's time.
        val dueAfter = form.optLong("dueAfterMinutes")
        if (dueAfter > 0) at = maxOf(at, payload.triggerEpochMs + dueAfter * 60_000)
        val now = Date(at)
        // Locale.US keeps Latin digits on phones set to Persian or Arabic.
        fields.put("date", SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now))
        fields.put("time", SimpleDateFormat("HH:mm", Locale.US).format(now))

        val outbox = Outbox.get(context)
        val clientId = state.getString("clientId")
        // A second tap before the notification changed must not add a second entry.
        if (outbox.entries().none { it.clientId == clientId }) {
            outbox.add(
                JSONObject()
                    .put("clientId", clientId)
                    .put("userId", form.getLong("userId"))
                    .put("kind", payload.type)
                    .put("path", form.getString("path"))
                    .put("language", language)
                    .put("fields", fields)
                    .toString()
            )
        }
        UploadWorker.start(context, delaySeconds = UNDO_SECONDS)
        NativeEventBridge.dispatch("outboxChanged", """{"change":"added"}""")
    }

    private fun parse(step: JSONObject, raw: String): Pair<Any, String>? {
        if (step.getString("input") == "choice") {
            val options = step.getJSONArray("options")
            return (0 until options.length()).map(options::getJSONObject)
                .find { it.get("value").toString() == raw }
                ?.let { it.get("value") to it.getString("label") }
        }
        val number = parseNumber(raw) ?: return null
        val decimals = step.optInt("decimals", 0)
        if (number.stripTrailingZeros().scale() > decimals) return null
        if (number < BigDecimal(step.getString("min")) || number > BigDecimal(step.getString("max"))) return null
        val label = NumberFormat.getInstance(Locale(language)).format(number)
        return (if (decimals == 0) number.toInt() else number.toDouble()) to label
    }

    private fun summary() = (0 until labels.length()).joinToString(" · ") { labels.getString(it) }

    private fun text(key: String) = form.getJSONObject("texts").getString(key)

    private fun intent(context: Context, action: String, value: String?): PendingIntent {
        val intent = Intent(context, QuickLogReceiver::class.java).setAction(action)
            .putExtra(EXTRA_STATE, state.toString())
            // Different data keeps the buttons' intents apart; extras alone do not.
            .setData(Uri.fromParts("diacoo", "${payload.id}/${answers.length()}/$value", null))
        if (value != null) intent.putExtra(EXTRA_VALUE, value)
        // Android writes the typed text into the intent, so that one must be mutable.
        val mutability = when {
            action != ACTION_ANSWER || value != null -> PendingIntent.FLAG_IMMUTABLE
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> PendingIntent.FLAG_MUTABLE
            else -> 0
        }
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or mutability)
    }

    companion object {
        const val ACTION_ANSWER = "ir.diacooapp.QUICK_LOG_ANSWER"
        const val ACTION_UNDO = "ir.diacooapp.QUICK_LOG_UNDO"
        const val EXTRA_STATE = "quick_log_state"
        const val EXTRA_VALUE = "quick_log_value"
        const val KEY_TEXT = "quick_log_text"
        const val UNDO_SECONDS = 30L
        private const val CONFIRMATION_MS = 10 * 60_000L
        private val CHOICE_IDS = intArrayOf(R.id.choice_1, R.id.choice_2, R.id.choice_3, R.id.choice_4, R.id.choice_5)

        fun start(payload: AlarmPayload) = QuickLog(
            JSONObject()
                .put("alarm", payload.toJson())
                .put("clientId", UUID.randomUUID().toString())
                .put("answers", JSONArray())
                .put("labels", JSONArray())
        )

        fun fromState(rawState: String) = QuickLog(JSONObject(rawState))

        /** Reads what people type: Latin, Persian or Arabic digits, and any decimal mark. */
        internal fun parseNumber(raw: String): BigDecimal? {
            val latin = raw.trim().map { char ->
                when {
                    char.isDigit() -> Character.digit(char, 10).digitToChar()
                    char in ",/٫،" -> '.'
                    else -> char
                }
            }.joinToString("")
            return if (Regex("""\d{1,6}(\.\d{1,3})?""").matches(latin)) BigDecimal(latin) else null
        }
    }
}
