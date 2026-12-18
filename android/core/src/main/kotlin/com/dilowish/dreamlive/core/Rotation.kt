package com.dilowish.dreamlive.core

import kotlin.random.Random

// When the wallpaper becomes visible (screen on, back to home), maybe show the next dream.
// No timers, no loops: this runs once per visibility event. State is saved by the app, so it survives restarts.

enum class Order { SEQUENTIAL, RANDOM }

/** [minMinutes]: 0 = every time the wallpaper shows, N = at most every N minutes, -1 = only by hand. */
data class RotPrefs(val minMinutes: Int = 0, val order: Order = Order.SEQUENTIAL) {
    companion object { val CHOICES = listOf(0, 5, 10, 15, 30, 60, -1) }
}

data class RotState(val index: Int = -1, val lastChange: Long = 0L, val lastId: String? = null)

object Rotation {
    /** Called when the wallpaper becomes visible. [ids] = dreams in the pack, in order. [now] in ms. */
    fun onVisible(s: RotState, ids: List<String>, now: Long, p: RotPrefs, rnd: Random = Random.Default): RotState {
        if (ids.isEmpty()) return RotState()
        // A new pack, or the dream we showed is gone: start again.
        val pos = s.lastId?.let { ids.indexOf(it) } ?: -1
        if (s.index < 0 || pos < 0) return RotState(if (p.order == Order.RANDOM) rnd.nextInt(ids.size) else 0, now, null).named(ids)
        val cur = s.copy(index = pos)
        if (p.minMinutes < 0) return cur
        if (now < cur.lastChange) return cur.copy(lastChange = now) // the clock went back: wait a full interval again
        if (p.minMinutes > 0 && now - cur.lastChange < p.minMinutes * 60_000L) return cur
        return next(cur, ids, now, p.order, rnd)
    }

    /** The next dream now (also the "Next dream" button). Random never shows the same dream twice in a row. */
    fun next(s: RotState, ids: List<String>, now: Long, order: Order, rnd: Random = Random.Default): RotState {
        if (ids.isEmpty()) return RotState()
        val n = ids.size
        val i = when {
            n == 1 -> 0
            order == Order.SEQUENTIAL -> if (s.index < 0) 0 else (s.index + 1) % n
            else -> { val r = rnd.nextInt(n - 1); if (s.index in 0 until n && r >= s.index) r + 1 else r }
        }
        return RotState(i, now, ids[i])
    }

    /**
     * Lock-screen picture mode checks in the background with Android's JobScheduler, whose shortest period is 15 minutes.
     * So: the person's interval, but never under 15; "only by hand" still checks every 6 hours to keep "days to go" right.
     */
    fun lockCheckMinutes(minMinutes: Int): Int = when { minMinutes < 0 -> 360; minMinutes < 15 -> 15; else -> minMinutes }

    private fun RotState.named(ids: List<String>) = copy(lastId = ids[index])
}
