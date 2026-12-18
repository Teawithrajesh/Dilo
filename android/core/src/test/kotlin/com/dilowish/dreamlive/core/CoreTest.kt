package com.dilowish.dreamlive.core

import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.file.Files
import java.time.Instant
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class RotationTest {
    @Test fun lockModeChecksNoMoreOftenThanAndroidAllows() {
        assertEquals(listOf(15, 15, 15, 15, 30, 60, 360), RotPrefs.CHOICES.map { Rotation.lockCheckMinutes(it) })
    }

    private val ids = listOf("a", "b", "c")
    private val min = 60_000L

    @Test fun firstShowStartsAtTheFirstDream() {
        val s = Rotation.onVisible(RotState(), ids, 1000, RotPrefs())
        assertEquals(RotState(0, 1000, "a"), s)
    }

    @Test fun everyTimeGoesInOrderAndWrapsAround() {
        var s = Rotation.onVisible(RotState(), ids, 0, RotPrefs())
        val seen = mutableListOf<String?>(s.lastId)
        repeat(4) { s = Rotation.onVisible(s, ids, (it + 1) * 1000L, RotPrefs()); seen += s.lastId }
        assertEquals<List<String?>>(listOf("a", "b", "c", "a", "b"), seen)
    }

    @Test fun minimumIntervalIsRespected() {
        val p = RotPrefs(minMinutes = 15)
        val s0 = Rotation.onVisible(RotState(), ids, 0, p)
        assertEquals("a", Rotation.onVisible(s0, ids, 14 * min, p).lastId)
        assertEquals("b", Rotation.onVisible(s0, ids, 15 * min, p).lastId)
    }

    @Test fun manualNeverChangesByItself() {
        val p = RotPrefs(minMinutes = -1)
        val s0 = Rotation.onVisible(RotState(), ids, 0, p)
        assertEquals("a", Rotation.onVisible(s0, ids, 999 * min, p).lastId)
        assertEquals("b", Rotation.next(s0, ids, 5, Order.SEQUENTIAL).lastId)
    }

    @Test fun randomNeverRepeatsTheSameDreamTwice() {
        val rnd = Random(7)
        var s = Rotation.onVisible(RotState(), ids, 0, RotPrefs(order = Order.RANDOM), rnd)
        repeat(500) {
            val n = Rotation.onVisible(s, ids, (it + 1) * 1000L, RotPrefs(order = Order.RANDOM), rnd)
            assertNotEquals(s.lastId, n.lastId)
            s = n
        }
    }

    @Test fun aNewPackOrRemovedDreamStartsAgainAndAnOrderChangeFollowsTheDream() {
        val s = RotState(1, 0, "b")
        assertEquals("x", Rotation.onVisible(s, listOf("x", "y"), 10, RotPrefs()).lastId)
        // "b" moved to position 0: next is position 1.
        assertEquals("a", Rotation.onVisible(s, listOf("b", "a", "c"), 10, RotPrefs()).lastId)
        assertEquals(RotState(), Rotation.onVisible(s, emptyList(), 10, RotPrefs()))
    }

    @Test fun clockGoingBackWaitsInsteadOfFlipping() {
        val p = RotPrefs(minMinutes = 10)
        val s = Rotation.onVisible(RotState(2, 100 * min, "c"), ids, 50 * min, p)
        assertEquals("c", s.lastId); assertEquals(50 * min, s.lastChange)
    }

    @Test fun oneDreamStaysPut() {
        val s = Rotation.onVisible(RotState(0, 0, "a"), listOf("a"), 10 * min, RotPrefs(order = Order.RANDOM))
        assertEquals("a", s.lastId)
    }
}

class CountdownTest {
    private val now = Instant.parse("2026-12-18T04:30:00Z") // 10:00 in India

    @Test fun daysInTheDreamsOwnTimeZone() {
        assertEquals(744, Countdown.days("2028-12-31", "Asia/Kolkata", now))
        assertEquals(0, Countdown.days("2026-12-18", "Asia/Kolkata", now))
        assertEquals(-8, Countdown.days("2026-12-10", "Asia/Kolkata", now))
        assertNull(Countdown.days("", "Asia/Kolkata", now))
        // 18 Dec 00:30 in India is still 17 Dec in New York.
        assertEquals(1, Countdown.days("2026-12-18", "America/New_York", Instant.parse("2026-12-17T19:00:00Z")))
    }

    @Test fun indianGroupingLikeTheWebsite() {
        assertEquals("744", Countdown.indian(744))
        assertEquals("1,234", Countdown.indian(1234))
        assertEquals("12,34,567", Countdown.indian(1234567))
        assertEquals("DAYS TO GO", Countdown.fill("{DAYS} TO GO", 2))
        assertEquals("1 DAY TO GO", Countdown.fill("{n} {DAYS} TO GO", 1))
    }

    @Test fun beforeOnAndAfterTheDay() {
        val item = CdItem("{n} {DAYS} TO GO", .1, .5, "left", CdFont("jakarta", 700, false, .03), "#ffffff", 0.0, 0.0)
        val today = item.copy(tpl = "TODAY IS THE DAY")
        val live = Live(listOf(item), listOf(today))
        assertEquals("1,000 DAYS TO GO", Countdown.lines(live, 1000).single().second)
        assertEquals("TODAY IS THE DAY", Countdown.lines(live, 0).single().second)
        assertTrue(Countdown.lines(live, -3).isEmpty())
        assertTrue(Countdown.lines(live, null).isEmpty())
    }
}

class PackTest {
    /** A real pack made by the website (tests/dreamlive-pack.spec.ts saves it). Keeps both sides in step. */
    @Test fun realWebsitePackImports() {
        val dir = Files.createTempDirectory("webpack").toFile()
        val m = javaClass.getResourceAsStream("/web-pack.zip")!!.use { PackRules.unpack(it, dir) }
        assertEquals(listOf("dr_a", "dr_b"), m.dreams.map { it.id })
        assertEquals(listOf("{n} {DAYS} TO GO"), m.dreams[0].lock.countdown.future.map { it.tpl })
        assertEquals(m, PackRules.readManifest(dir))
        dir.deleteRecursively()
    }

    private val jpeg = byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte(), 0xE0.toByte(), 1, 2, 3)
    private fun manifest(extra: String = "", image: String = "img/dr_a-lock.jpg", tpl: String = "{n} {DAYS} TO GO", color: String = "#ffb000") = """
        {"format":"dilo-dreamlive-pack","v":1,"createdAt":"2026-12-18T04:30:00Z","size":{"w":1080,"h":2340},"dreams":[
          {"id":"dr_a","title":"Our home","version":3,"targetDate":"2028-12-31","timezone":"Asia/Kolkata"$extra,
           "lock":{"image":"$image","countdown":{"future":[{"tpl":"$tpl","x":0.5,"y":0.6,"align":"center","font":{"family":"cinzel","weight":600,"italic":false,"size":0.04},"color":"$color","spacing":0.004,"shadow":0.012}],"today":[]}},
           "home":{"image":"img/dr_a-home.jpg","countdown":{"future":[],"today":[]}}}]}
    """.trimIndent()

    private fun zipOf(vararg files: Pair<String, ByteArray>): ByteArray {
        val bos = ByteArrayOutputStream()
        ZipOutputStream(bos).use { z -> for ((n, b) in files) { z.putNextEntry(ZipEntry(n)); z.write(b); z.closeEntry() } }
        return bos.toByteArray()
    }
    private fun tmp(): File = Files.createTempDirectory("pack").toFile().also { it.deleteOnExit() }.resolve("out")
    private fun unpack(bytes: ByteArray) = PackRules.unpack(ByteArrayInputStream(bytes), tmp())
    private fun good(m: String = manifest()) = zipOf("manifest.json" to m.toByteArray(), "img/dr_a-lock.jpg" to jpeg, "img/dr_a-home.jpg" to jpeg)

    @Test fun aGoodPackIsRead() {
        val dest = tmp()
        val m = PackRules.unpack(ByteArrayInputStream(good()), dest)
        assertEquals("Our home", m.dreams.single().title)
        assertTrue(File(dest, "img/dr_a-lock.jpg").exists())
        assertEquals("{n} {DAYS} TO GO", m.dreams.single().lock.countdown.future.single().tpl)
        assertEquals(m, PackRules.readManifest(dest))
        File(dest, "img/dr_a-home.jpg").delete()
        assertFailsWith<PackError> { PackRules.readManifest(dest) }
    }

    @Test fun unknownExtraFieldsAreIgnored() { unpack(good(manifest(extra = ""","amount":"5000000""""))) }

    @Test fun pathTricksAndStrangeFilesAreRefused() {
        for (bad in listOf("../evil.jpg", "/etc/x.jpg", "img/../../x.jpg", "img/a b-lock.jpg", "img/x-lock.png", "img\\x-lock.jpg", "run.sh")) {
            assertFailsWith<PackError>(bad) { unpack(zipOf("manifest.json" to manifest().toByteArray(), bad to jpeg)) }
        }
    }

    @Test fun picturesMustBeRealJpegsAndAllBePresent() {
        assertFailsWith<PackError> { unpack(zipOf("manifest.json" to manifest().toByteArray(), "img/dr_a-lock.jpg" to "<html>".toByteArray(), "img/dr_a-home.jpg" to jpeg)) }
        assertFailsWith<PackError> { unpack(zipOf("manifest.json" to manifest().toByteArray(), "img/dr_a-lock.jpg" to jpeg)) }
        assertFailsWith<PackError> { unpack(zipOf("img/dr_a-lock.jpg" to jpeg)) }
    }

    @Test fun badValuesAreRefused() {
        assertFailsWith<PackError> { unpack(good(manifest(tpl = "{n} <script>"))) }
        assertFailsWith<PackError> { unpack(good(manifest(color = "red"))) }
        assertFailsWith<PackError> { unpack(good(manifest(image = "img/other-lock.jpg"))) }
        assertFailsWith<PackError> { unpack(good(manifest().replace("dilo-dreamlive-pack", "other"))) }
        assertFailsWith<PackError> { unpack(good(manifest().replace("Asia/Kolkata", "Mars/Base"))) }
        assertFailsWith<PackError> { unpack(good(manifest().replace("2028-12-31", "2028-13-45"))) }
        assertFailsWith<PackError> { unpack(good("not json")) }
    }

    @Test fun duplicateAndOversizedFilesAreRefused() {
        val big = ByteArray((PackRules.MAX_FILE_BYTES + 1).toInt()).also { jpeg.copyInto(it) }
        assertFailsWith<PackError> { unpack(zipOf("manifest.json" to manifest().toByteArray(), "img/dr_a-lock.jpg" to big)) }
    }
}
