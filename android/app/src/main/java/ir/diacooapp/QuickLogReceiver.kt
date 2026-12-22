package ir.diacooapp

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.RemoteInput

/** Handles the buttons and the text field inside reminders. */
class QuickLogReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val quickLog = QuickLog.fromState(intent.getStringExtra(QuickLog.EXTRA_STATE) ?: return)
        when (intent.action) {
            QuickLog.ACTION_UNDO -> quickLog.undo(context)
            QuickLog.ACTION_ANSWER -> {
                val typed = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(QuickLog.KEY_TEXT)
                quickLog.answer(context, (typed ?: intent.getStringExtra(QuickLog.EXTRA_VALUE) ?: "").toString())
            }
        }
    }
}
