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

    companion object { const val STAMP = "stamp"; const val NUDGE = "nudge" }
}
