package com.dilowish.dreamlive

import android.app.WallpaperManager
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.SystemClock
import android.service.wallpaper.WallpaperService
import android.util.Log
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.dilowish.dreamlive.core.RotPrefs
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.io.ByteArrayInputStream

/** Runs on a real Android system (an emulator in CI): pack import, drawing, lock-screen picture mode. */
@RunWith(AndroidJUnit4::class)
class DeviceTest {
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val ctx = ins.targetContext
    private val prefs = Prefs(ctx)

    @Before fun clean() {
        // Earlier tests may have left a background check scheduled or lock-picture work queued: stop and finish them first.
        StaticLock.disable(ctx)
        StaticLock.drain()
        prefs.sp.edit().clear().commit()
        PackStore.dir(ctx).deleteRecursively()
        Diag(ctx).reset()
    }

    @After fun off() { StaticLock.disable(ctx); StaticLock.drain() }

    private fun import() = ins.context.assets.open("web-pack.zip").use { PackStore.import(ctx, it) }.also { prefs.newPack() }

    @Test fun importsThePackMadeByTheWebsite() {
        val m = import()
        assertEquals(listOf("dr_a", "dr_b"), m.dreams.map { it.id })
        assertEquals(m, PackStore.load(ctx))
    }

    @Test fun aBrokenFileIsRefusedAndTheOldPackStays() {
        import()
        try { PackStore.import(ctx, ByteArrayInputStream("not a zip".toByteArray())); fail("should refuse") } catch (e: Exception) { /* expected */ }
        assertEquals(2, PackStore.load(ctx)!!.dreams.size)
    }

    @Test fun drawsTodaysDaysToGoOnThePicture() {
        val m = import()
        val d = m.dreams.first()
        val painter = Painter(ctx)
        val plain = Pictures.make(ctx, painter, d, lock = true, days = null)!!
        val t = SystemClock.elapsedRealtime()
        val withDays = Pictures.make(ctx, painter, d, lock = true, days = 742)!!
        val ms = SystemClock.elapsedRealtime() - t
        Log.i("DreamLiveTest", "one lock picture with countdown: $ms ms (${withDays.width}×${withDays.height})")
        assertEquals(m.size.w, withDays.width)
        assertEquals(m.size.h, withDays.height)
        // The countdown line sits at item.y: pixels there change, the top of the picture doesn't.
        val item = d.lock.countdown.future.first()
        val y0 = (item.y * plain.height).toInt()
        assertTrue("countdown drawn", changed(plain, withDays, y0, y0 + (item.font.size * plain.width * 1.4).toInt()) > 200)
        assertEquals(0, changed(plain, withDays, 0, plain.height / 10))
        assertTrue("drawing took $ms ms", ms < 3000)
    }

    private fun changed(a: Bitmap, b: Bitmap, from: Int, to: Int): Int {
        var n = 0
        for (y in from.coerceAtLeast(0) until to.coerceAtMost(a.height) step 2) for (x in 0 until a.width step 2) if (a.getPixel(x, y) != b.getPixel(x, y)) n++
        return n
    }

    @Test fun lockModeSetsTheLockPictureOnlyWhenSomethingChanged() {
        import()
        prefs.staticOn = true
        prefs.rot = RotPrefs(minMinutes = 0)
        val wm = WallpaperManager.getInstance(ctx)
        val before = wm.getWallpaperId(WallpaperManager.FLAG_LOCK)
        assertTrue(StaticLock.update(ctx, advance = true)) // first time: the first dream
        assertEquals("dr_a", prefs.state.lastId)
        assertNotEquals(before, wm.getWallpaperId(WallpaperManager.FLAG_LOCK))
        assertFalse("same dream, same day: nothing written", StaticLock.update(ctx, advance = false))
        assertTrue(StaticLock.update(ctx, advance = true))
        assertEquals("the next dream", "dr_b", prefs.state.lastId)
        assertEquals(2, Diag(ctx).get(Diag.LOCK_SETS))
    }

    @Test fun lockModeIsOffUntilTurnedOn() {
        import()
        assertFalse(StaticLock.update(ctx, advance = true))
        assertNull(StaticLock.scheduled(ctx))
    }

    @Test fun lockModeChecksInTheBackgroundAndStopsWhenTurnedOff() {
        import()
        StaticLock.enable(ctx)
        val job = StaticLock.scheduled(ctx)
        assertNotNull(job)
        assertEquals(15 * 60_000L, job!!.intervalMillis)
        assertTrue(job.isPersisted)
        prefs.rot = RotPrefs(minMinutes = 60)
        StaticLock.schedule(ctx)
        assertEquals(60 * 60_000L, StaticLock.scheduled(ctx)!!.intervalMillis)
        StaticLock.disable(ctx)
        assertNull(StaticLock.scheduled(ctx))
        assertFalse(prefs.staticOn)
    }

    @Test fun theLiveWallpaperIsOfferedToAndroid() {
        val found = ctx.packageManager.queryIntentServices(Intent(WallpaperService.SERVICE_INTERFACE).setPackage(ctx.packageName), PackageManager.GET_META_DATA)
        assertEquals(1, found.size)
        assertNotNull(found[0].serviceInfo.metaData?.getInt(WallpaperService.SERVICE_META_DATA))
    }
}
