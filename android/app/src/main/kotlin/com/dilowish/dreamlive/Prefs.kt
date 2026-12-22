package com.dilowish.dreamlive

import android.content.Context
import android.content.SharedPreferences
import com.dilowish.dreamlive.core.Order
import com.dilowish.dreamlive.core.RotPrefs
import com.dilowish.dreamlive.core.RotState

/** Settings and the rotation state, on this phone only (survives restarts and reboots). */
class Prefs(ctx: Context) {
    val sp: SharedPreferences = ctx.getSharedPreferences("dreamlive", Context.MODE_PRIVATE)

    var rot: RotPrefs
        get() = RotPrefs(sp.getInt("min", 0).takeIf { it in RotPrefs.CHOICES } ?: 0, if (sp.getString("order", "seq") == "random") Order.RANDOM else Order.SEQUENTIAL)
        set(v) { sp.edit().putInt("min", v.minMinutes).putString("order", if (v.order == Order.RANDOM) "random" else "seq").apply() }

    var state: RotState
        get() = RotState(sp.getInt("idx", -1), sp.getLong("at", 0L), sp.getString("id", null))
        set(v) { sp.edit().putInt("idx", v.index).putLong("at", v.lastChange).putString("id", v.lastId).apply() }

    /** Changes when a new pack is imported; the wallpaper reloads it. */
    val stamp: Long get() = sp.getLong(STAMP, 0L)
    fun newPack() { sp.edit().putLong(STAMP, System.currentTimeMillis()).putInt("idx", -1).remove("id").apply() }

    /** "Next dream" from the app: the wallpaper redraws. */
    fun nudge() { sp.edit().putLong(NUDGE, System.nanoTime()).apply() }

    /** Lock-screen picture mode is on (the person turned it on). */
    var staticOn: Boolean
        get() = sp.getBoolean("static", false)
        set(v) { sp.edit().putBoolean("static", v).apply() }

    /** Which dream + day is on the lock screen now, so the same picture is not written twice. */
    var staticKey: String
        get() = sp.getString("staticKey", "") ?: ""
        set(v) { sp.edit().putString("staticKey", v).apply() }

    /** Step 7b: the signed link to this person's pictures (null = not connected to a DILO account). */
    var cloudLink: String?
        get() = sp.getString("cloudLink", null)
        set(v) { sp.edit().apply { if (v == null) remove("cloudLink") else putString("cloudLink", v) }.apply() }

    /** Last time a sync worked / was tried (ms), and what the person should read about the last try. */
    var cloudOk: Long
        get() = sp.getLong("cloudOk", 0L)
        set(v) { sp.edit().putLong("cloudOk", v).apply() }
    var cloudTried: Long
        get() = sp.getLong("cloudTried", 0L)
        set(v) { sp.edit().putLong("cloudTried", v).apply() }
    var cloudNote: String
        get() = sp.getString("cloudNote", "") ?: ""
        set(v) { sp.edit().putString("cloudNote", v).apply() }

    companion object { const val STAMP = "stamp"; const val NUDGE = "nudge" }
}
