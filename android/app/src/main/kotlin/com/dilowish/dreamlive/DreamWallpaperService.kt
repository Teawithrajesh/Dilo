package com.dilowish.dreamlive

import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.os.Build
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder
import com.dilowish.dreamlive.core.Manifest
import com.dilowish.dreamlive.core.Rotation

/**
 * The live wallpaper. It draws ONE still picture and then does nothing:
 * no loop, no timer, no wake lock, no network. It only wakes up when Android says the wallpaper became
 * visible (screen on, back to the home screen) or the phone was unlocked, then maybe moves to the next
 * dream (Rotation rules + the user's minimum interval) and draws once.
 */
class DreamWallpaperService : WallpaperService() {
    override fun onCreateEngine(): Engine = DreamEngine()

    inner class DreamEngine : Engine() {
        private val ctx: Context get() = this@DreamWallpaperService
        private val prefs by lazy { Prefs(ctx) }
        private val painter by lazy { Painter(ctx) }
        private val diag by lazy { Diag(ctx) }
        private var manifest: Manifest? = null
        private var loadedStamp = -1L
        private var cacheKey = ""
        private var cache: Bitmap? = null
        private var registered = false

        /** Unlocking doesn't always change visibility: redraw so the home-screen version shows. */
        private val unlock = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) { if (isVisible) draw() }
        }
        private val changed = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
            if (key == Prefs.STAMP || key == Prefs.NUDGE) draw()
        }

        override fun onCreate(holder: SurfaceHolder) {
            super.onCreate(holder)
            setTouchEventsEnabled(false)
            val f = IntentFilter(Intent.ACTION_USER_PRESENT)
            if (Build.VERSION.SDK_INT >= 33) ctx.registerReceiver(unlock, f, Context.RECEIVER_NOT_EXPORTED) else ctx.registerReceiver(unlock, f)
            registered = true
            prefs.sp.registerOnSharedPreferenceChangeListener(changed)
        }

        override fun onDestroy() {
            if (registered) runCatching { ctx.unregisterReceiver(unlock) }
            prefs.sp.unregisterOnSharedPreferenceChangeListener(changed)
            cache?.recycle(); cache = null
            super.onDestroy()
        }

        override fun onVisibilityChanged(visible: Boolean) {
            if (!visible) return
            val m = pack()
            if (m != null && !isPreview) {
                diag.count(Diag.VISIBLE)
                val before = prefs.state.lastId
                prefs.state = Rotation.onVisible(prefs.state, m.dreams.map { it.id }, System.currentTimeMillis(), prefs.rot)
                if (prefs.state.lastId != before) diag.count(Diag.CHANGES)
                // Lock-screen picture mode: get the next lock picture ready in the background (only if it changed).
                if (prefs.staticOn) StaticLock.updateAsync(ctx, advance = false)
            }
            draw()
        }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height)
            cacheKey = ""
            draw()
        }

        override fun onSurfaceRedrawNeeded(holder: SurfaceHolder) { draw() }

        private fun pack(): Manifest? {
            if (prefs.stamp != loadedStamp) { manifest = PackStore.load(ctx); loadedStamp = prefs.stamp; cacheKey = "" }
            return manifest
        }

        /** The picture for now: which dream, lock or home version, with today's days-to-go. */
        private fun picture(): Bitmap? {
            val m = pack() ?: return null
            val d = Pictures.current(m, prefs) ?: return null
            val locked = (ctx.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager).isKeyguardLocked
            val days = Pictures.days(d)
            val key = "$loadedStamp|${d.id}|$locked|$days"
            if (key == cacheKey && cache?.isRecycled == false) return cache
            val out = Pictures.make(ctx, painter, d, locked, days) ?: return null
            cache?.takeIf { it !== out }?.recycle()
            cache = out; cacheKey = key
            return out
        }

        private fun draw() {
            val holder = surfaceHolder
            val c: Canvas = runCatching { holder.lockCanvas() }.getOrNull() ?: return
            try {
                diag.timed(Diag.DRAW_MS) {
                    val bmp = runCatching { picture() }.onFailure { diag.problem("draw: ${it.javaClass.simpleName}") }.getOrNull()
                    if (bmp == null) empty(c) else cover(c, bmp)
                }
                if (!isPreview) diag.count(Diag.DRAWS)
            } finally {
                runCatching { holder.unlockCanvasAndPost(c) }
            }
        }

        /** Fills the screen with the picture, cropping the edges if the shapes differ (like the website). */
        private fun cover(c: Canvas, b: Bitmap) {
            val s = maxOf(c.width.toFloat() / b.width, c.height.toFloat() / b.height)
            val sw = (c.width / s).toInt(); val sh = (c.height / s).toInt()
            val sx = (b.width - sw) / 2; val sy = (b.height - sh) / 2
            c.drawColor(Color.BLACK)
            c.drawBitmap(b, Rect(sx, sy, sx + sw, sy + sh), Rect(0, 0, c.width, c.height), Paint(Paint.FILTER_BITMAP_FLAG))
        }

        private fun empty(c: Canvas) {
            c.drawColor(Color.rgb(10, 20, 64))
            val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textAlign = Paint.Align.CENTER; textSize = c.width / 18f }
            c.drawText("DreamLive", c.width / 2f, c.height * 0.45f, p)
            p.textSize = c.width / 30f; p.color = Color.rgb(255, 176, 0)
            c.drawText("Open the DreamLive app to add your dreams", c.width / 2f, c.height * 0.5f, p)
        }
    }
}
