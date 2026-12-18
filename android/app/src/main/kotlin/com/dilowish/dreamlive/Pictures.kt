package com.dilowish.dreamlive

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import com.dilowish.dreamlive.core.Countdown
import com.dilowish.dreamlive.core.Manifest
import com.dilowish.dreamlive.core.PackDream
import java.io.File
import java.time.Instant

/** One place that turns a dream from the pack into today's picture (live wallpaper and lock-screen mode share it). */
object Pictures {
    /** The dream on show now: the one the rotation chose, or the first. */
    fun current(m: Manifest, prefs: Prefs): PackDream? = m.dreams.firstOrNull { it.id == prefs.state.lastId } ?: m.dreams.firstOrNull()

    fun days(d: PackDream, now: Instant = Instant.now()): Long? = Countdown.days(d.targetDate, d.timezone, now)

    /** Today's picture for the lock or the home screen, or null if the file can't be read. */
    fun make(ctx: Context, painter: Painter, d: PackDream, lock: Boolean, days: Long?): Bitmap? {
        val v = if (lock) d.lock else d.home
        val base = BitmapFactory.decodeFile(File(PackStore.dir(ctx), v.image).path) ?: return null
        val out = painter.compose(base, v.countdown, days)
        if (out !== base) base.recycle()
        return out
    }
}
