package com.dilowish.dreamlive

import android.content.Context
import android.os.SystemClock

/**
 * Counters for the "Phone report" (device tests and battery checks). Only numbers: no dream titles, no pictures.
 * Kept in a separate file so writing them never wakes the wallpaper's settings listener.
 * CPU time is the real time this app's thread spent working (SystemClock.currentThreadTimeMillis).
 */
class Diag(ctx: Context) {
    private val sp = ctx.getSharedPreferences("dreamlive-diag", Context.MODE_PRIVATE)

    init { if (!sp.contains(SINCE)) reset() }

    fun reset() { sp.edit().clear().putLong(SINCE, System.currentTimeMillis()).apply() }

    fun count(key: String, add: Long = 1) { sp.edit().putLong(key, sp.getLong(key, 0L) + add).apply() }

    fun get(key: String): Long = sp.getLong(key, 0L)

    fun problem(msg: String) { sp.edit().putString(PROBLEM, msg.take(200)).apply() }

    val lastProblem: String? get() = sp.getString(PROBLEM, null)

    /** Runs [work] and adds its CPU time (ms) to [cpuKey]. */
    inline fun <T> timed(cpuKey: String, work: () -> T): T {
        val t = SystemClock.currentThreadTimeMillis()
        try { return work() } finally { count(cpuKey, SystemClock.currentThreadTimeMillis() - t) }
    }

    companion object {
        const val SINCE = "since"; const val PROBLEM = "problem"
        const val VISIBLE = "visible"; const val CHANGES = "changes"; const val DRAWS = "draws"; const val DRAW_MS = "drawMs"
        const val LOCK_SETS = "lockSets"; const val LOCK_MS = "lockMs"; const val JOB_RUNS = "jobRuns"
    }
}
