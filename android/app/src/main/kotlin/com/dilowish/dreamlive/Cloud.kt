package com.dilowish.dreamlive

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import com.dilowish.dreamlive.core.CloudRules
import com.dilowish.dreamlive.core.CloudSync
import com.dilowish.dreamlive.core.Fetch
import com.dilowish.dreamlive.core.HttpFetch
import com.dilowish.dreamlive.core.LinkGone
import com.dilowish.dreamlive.core.PackError
import com.dilowish.dreamlive.core.SyncResult
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors

/**
 * Step 7b: the app gets its wallpaper pictures from the person's DILO account (founder's choices, 22 Dec 2026:
 * joined with a link from dilowish.com, no password in the app; sync when the app is opened, on "Sync now" and once
 * a day on Wi-Fi — never polling). A failed sync never changes the pictures in use ("last known good").
 * Disconnecting forgets the link; the pictures stay until the person imports or connects again.
 */
object Cloud {
    const val JOB_ID = 6002
    private const val DAY = 24 * 60 * 60_000L
    /** "When the app is opened" — but not again if it was tried in the last few minutes. */
    private const val OPEN_GAP = 5 * 60_000L
    private val worker = Executors.newSingleThreadExecutor()

    fun connected(ctx: Context) = Prefs(ctx).cloudLink != null

    /** Saves the link (already checked with [CloudRules.manifestLink]) and starts the daily check. */
    fun connect(ctx: Context, link: String) {
        val p = Prefs(ctx)
        p.cloudLink = link
        p.cloudOk = 0L
        p.cloudNote = ""
        schedule(ctx, replace = true)
    }

    fun disconnect(ctx: Context) {
        val p = Prefs(ctx)
        p.cloudLink = null
        p.cloudNote = ""
        p.cloudOk = 0L
        jobs(ctx).cancel(JOB_ID)
    }

    /** Once a day, only on Wi-Fi (unmetered), kept after a restart. Android picks the exact moment. */
    fun schedule(ctx: Context, replace: Boolean = false) {
        if (!connected(ctx) || (!replace && scheduled(ctx) != null)) return
        val job = JobInfo.Builder(JOB_ID, ComponentName(ctx, CloudJob::class.java))
            .setPeriodic(DAY)
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_UNMETERED)
            .setPersisted(true)
            .build()
        jobs(ctx).schedule(job)
    }

    fun scheduled(ctx: Context): JobInfo? = jobs(ctx).getPendingJob(JOB_ID)
    private fun jobs(ctx: Context): JobScheduler = ctx.getSystemService(JobScheduler::class.java)!!

    /** The app was opened: sync if connected and not tried in the last few minutes. */
    fun onOpen(ctx: Context, done: (String) -> Unit) {
        val p = Prefs(ctx)
        if (p.cloudLink == null || System.currentTimeMillis() - p.cloudTried < OPEN_GAP) return
        syncAsync(ctx, done)
    }

    fun syncAsync(ctx: Context, done: ((String) -> Unit)? = null) {
        val app = ctx.applicationContext
        worker.execute { val msg = runCatching { sync(app) }.getOrElse { "Sync failed. Your pictures stay." }; done?.invoke(msg) }
    }

    /** Waits until queued syncs have finished (tests). */
    fun drain() { worker.submit {}.get() }

    /** One sync. Returns what to tell the person. */
    fun sync(ctx: Context, net: Fetch = HttpFetch()): String = synchronized(PackStore) {
        val p = Prefs(ctx)
        val link = p.cloudLink ?: return "Not connected to a DILO account."
        p.cloudTried = System.currentTimeMillis()
        val stage = File(ctx.filesDir, "pack-cloud").apply { deleteRecursively() }
        val msg = try {
            val r = CloudSync.fetch(link, PackStore.dir(ctx), stage, net)
            val text = when (r) {
                is SyncResult.Same -> "✓ Up to date."
                is SyncResult.Updated -> {
                    val m = r.manifest
                    if (m == null) PackStore.clear(ctx) else PackStore.install(ctx, stage, m)
                    p.newPack()
                    if (p.staticOn) StaticLock.update(ctx, advance = false, force = true)
                    if (m == null) "Your account has no wallpaper dreams right now. On dilowish.com, turn on “use for wallpapers” for a dream."
                    else "✓ Updated: ${m.dreams.size} ${if (m.dreams.size == 1) "dream" else "dreams"} (${r.downloaded} new ${if (r.downloaded == 1) "picture" else "pictures"})."
                }
            }
            if (p.cloudLink == link) p.cloudLink = r.link // the website's fresh link, so it never gets too old (unless disconnected meanwhile)
            p.cloudOk = System.currentTimeMillis()
            text
        } catch (e: LinkGone) {
            "This link no longer works (disconnected on dilowish.com?). Your pictures stay. To connect again, tap “📱 Connect the app” on dilowish.com."
        } catch (e: PackError) {
            "The pictures from your account can't be used: ${e.message} Your pictures stay."
        } catch (e: IOException) {
            "No internet, or DILO didn't answer. Your pictures stay; the app tries again later."
        } finally {
            stage.deleteRecursively()
        }
        p.cloudNote = msg
        msg
    }
}

/** The daily check (Wi-Fi only). Short work on the sync thread, then done. */
class CloudJob : JobService() {
    override fun onStartJob(params: JobParameters): Boolean {
        Cloud.syncAsync(this) { jobFinished(params, false) }
        return true
    }

    override fun onStopJob(params: JobParameters): Boolean = true
}
