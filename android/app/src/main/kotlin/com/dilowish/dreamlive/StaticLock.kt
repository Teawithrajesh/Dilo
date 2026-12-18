package com.dilowish.dreamlive

import android.app.WallpaperManager
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import com.dilowish.dreamlive.core.Rotation
import java.util.concurrent.Executors

/**
 * Lock-screen picture mode: for phones whose lock screen ignores live wallpapers (some Samsung, Xiaomi, …).
 * The app puts a normal still picture on the LOCK screen only (WallpaperManager FLAG_LOCK) and checks again with
 * Android's JobScheduler, at most every 15 minutes (Android's minimum; Android picks the exact moment, and battery
 * savers can delay it). The home screen is not touched. Turned on only by the person, after a warning.
 */
object StaticLock {
    const val JOB_ID = 6001
    private val worker = Executors.newSingleThreadExecutor()
    private val lock = Any()

    fun enable(ctx: Context) {
        Prefs(ctx).staticOn = true
        schedule(ctx)
        updateAsync(ctx, advance = false, force = true)
    }

    /** Stops the checks and gives the lock screen back to the home-screen wallpaper. */
    fun disable(ctx: Context) {
        val p = Prefs(ctx)
        p.staticOn = false
        p.staticKey = ""
        jobs(ctx).cancel(JOB_ID)
        worker.execute { runCatching { WallpaperManager.getInstance(ctx).clear(WallpaperManager.FLAG_LOCK) }.onFailure { Diag(ctx).problem("clear lock: ${it.javaClass.simpleName}") } }
    }

    /** (Re)schedules the periodic check, e.g. after the interval changed. */
    fun schedule(ctx: Context) {
        val p = Prefs(ctx)
        if (!p.staticOn) return
        val job = JobInfo.Builder(JOB_ID, ComponentName(ctx, StaticJob::class.java))
            .setPeriodic(Rotation.lockCheckMinutes(p.rot.minMinutes) * 60_000L)
            .setPersisted(true) // survives a restart (needs RECEIVE_BOOT_COMPLETED)
            .build()
        jobs(ctx).schedule(job)
    }

    /** Waits until lock-picture work already queued has finished (tests, and before reading the result). */
    fun drain() { worker.submit {}.get() }

    fun scheduled(ctx: Context): JobInfo? = jobs(ctx).getPendingJob(JOB_ID)

    private fun jobs(ctx: Context): JobScheduler = ctx.getSystemService(JobScheduler::class.java)!!

    fun updateAsync(ctx: Context, advance: Boolean, force: Boolean = false, done: (() -> Unit)? = null) {
        val app = ctx.applicationContext
        worker.execute { runCatching { update(app, advance, force) }.onFailure { Diag(app).problem("lock picture: ${it.javaClass.simpleName}") }; done?.invoke() }
    }

    /**
     * Moves to the next dream if the rules allow ([advance]) and puts today's lock picture on the lock screen.
     * Writes a new picture only when the dream or the day changed. Returns true if it set a picture.
     */
    fun update(ctx: Context, advance: Boolean, force: Boolean = false): Boolean = synchronized(lock) {
        val p = Prefs(ctx)
        if (!p.staticOn) return false
        val m = PackStore.load(ctx) ?: return false
        if (advance) p.state = Rotation.onVisible(p.state, m.dreams.map { it.id }, System.currentTimeMillis(), p.rot)
        val d = Pictures.current(m, p) ?: return false
        val days = Pictures.days(d)
        val key = "${p.stamp}|${d.id}|$days"
        if (!force && key == p.staticKey) return false
        val diag = Diag(ctx)
        diag.timed(Diag.LOCK_MS) {
            val bmp = Pictures.make(ctx, Painter(ctx), d, lock = true, days = days) ?: return false
            try { WallpaperManager.getInstance(ctx).setBitmap(bmp, null, true, WallpaperManager.FLAG_LOCK) } finally { bmp.recycle() }
        }
        diag.count(Diag.LOCK_SETS)
        p.staticKey = key
        true
    }
}

/** The background check for lock-screen picture mode. Short work on its own thread, then done. */
class StaticJob : JobService() {
    override fun onStartJob(params: JobParameters): Boolean {
        Diag(this).count(Diag.JOB_RUNS)
        StaticLock.updateAsync(this, advance = true) { jobFinished(params, false) }
        return true
    }

    override fun onStopJob(params: JobParameters): Boolean = true
}
