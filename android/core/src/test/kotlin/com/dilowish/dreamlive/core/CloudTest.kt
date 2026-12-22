package com.dilowish.dreamlive.core

import com.sun.net.httpserver.HttpServer
import java.io.File
import java.io.IOException
import java.net.InetSocketAddress
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** Step 7b: the app's sync from the DILO account. Uses a REAL manifest + pictures made by the website (web-cloud/). */
class CloudTest {
    private val res = File(javaClass.getResource("/web-cloud/manifest.json")!!.toURI()).parentFile
    private val webText = File(res, "manifest.json").readText()
    private val web = CloudRules.parse(webText, folderOfWeb())
    private val link = web.self!!

    private fun folderOfWeb(): String = Regex(""""self": "([^"]+)"""").find(webText)!!.groupValues[1].let { CloudRules.folderOf(it)!! }
    private fun tmp(name: String) = Files.createTempDirectory("cloud").toFile().resolve(name).also { it.parentFile.deleteOnExit() }

    /** The website's storage, faked: the manifest + the pictures, by their signed links. Counts downloads. */
    private inner class Server(var text: String = webText) : Fetch {
        var gets = 0
        var fail: IOException? = null
        override fun get(url: String, maxBytes: Int): ByteArray {
            gets++
            fail?.let { throw it }
            val bytes = if (url.substringBefore('?').endsWith("/manifest.json")) text.toByteArray()
                else File(res, web.files.entries.single { it.value == url }.key).readBytes()
            if (bytes.size > maxBytes) throw IOException("too big")
            return bytes
        }
    }

    @Test fun theLinkFromTheWebsiteIsAccepted() {
        val enc = java.net.URLEncoder.encode(link, "UTF-8")
        assertEquals(link, CloudRules.manifestLink("dilodreamlive://connect?m=$enc"))
        assertEquals(link, CloudRules.manifestLink("  $link \n")) // pasted
    }

    @Test fun otherLinksAreRefused() {
        val folder = CloudRules.folderOf(link)!!
        for (bad in listOf(
            "https://evil.example/storage/v1/object/sign/dreamlive-wall/${folder}manifest.json?token=t",
            link.replace("https://", "http://"),
            link.replace("dreamlive-wall", "dreamlive-media"),
            link.replace("manifest.json", "img/x-lock.jpg"),
            link.replace("/manifest.json", "/../manifest.json"),
            link.substringBefore("?token="),
            "$link&x=1",
            "$link#frag",
            "dilodreamlive://other?m=${java.net.URLEncoder.encode(link, "UTF-8")}",
            "intent://connect", "", "hello",
        )) assertNull(CloudRules.manifestLink(bad), bad)
    }

    @Test fun theAppIsBuiltForDilosOwnSupabaseProject() {
        val cfg = generateSequence(File("").absoluteFile) { it.parentFile }.map { File(it, "config/public-supabase.json") }.first { it.exists() }.readText()
        assertTrue(cfg.contains("\"url\": \"https://${CloudRules.HOST}\""), "CloudRules.HOST must match config/public-supabase.json")
    }

    @Test fun firstSyncDownloadsTheWebsitePictures() {
        val cur = tmp("pack"); val stage = tmp("stage")
        val s = Server()
        val r = assertIs<SyncResult.Updated>(CloudSync.fetch(link, cur, stage, s))
        assertEquals(listOf("dr_goa001"), r.manifest!!.dreams.map { it.id })
        assertEquals(2, r.downloaded); assertEquals(0, r.reused)
        assertEquals(link, r.link)
        assertEquals(r.manifest, PackRules.readManifest(stage)) // the same check the wallpaper does
        assertEquals(3, s.gets)
        // Installed (as the app does): the next sync finds nothing new and downloads only the small list.
        stage.renameTo(cur)
        val again = CloudSync.fetch(link, cur, tmp("stage2"), s)
        assertIs<SyncResult.Same>(again)
        assertEquals(4, s.gets)
    }

    @Test fun onlyChangedPicturesAreDownloaded() {
        val cur = tmp("pack"); CloudSync.fetch(link, cur.parentFile.resolve("x"), cur, Server())
        val d = web.dreams.single()
        // The website changed the title only: same pictures → copied from the phone, nothing downloaded.
        val s = Server(webText.replace("Our sea-facing home in Goa", "Our Goa home"))
        val r = assertIs<SyncResult.Updated>(CloudSync.fetch(link, cur, tmp("stage"), s))
        assertEquals("Our Goa home", r.manifest!!.dreams.single().title)
        assertEquals(0, r.downloaded); assertEquals(2, r.reused); assertEquals(1, s.gets)
        assertEquals(d.lock.image, r.manifest.dreams.single().lock.image)
    }

    @Test fun aFailedSyncChangesNothing() {
        val cur = tmp("pack"); CloudSync.fetch(link, cur.parentFile.resolve("x"), cur, Server())
        val before = PackRules.readManifest(cur)
        val s = Server(webText.replace("Our sea-facing home in Goa", "New")).apply { fail = IOException("no internet") }
        assertFailsWith<IOException> { CloudSync.fetch(link, cur, tmp("stage"), s) }
        assertFailsWith<LinkGone> { CloudSync.fetch(link, cur, tmp("stage"), Server().apply { fail = HttpStatus(400) }) }
        assertFailsWith<IOException> { CloudSync.fetch(link, cur, tmp("stage"), Server().apply { fail = HttpStatus(503) }) }
        assertEquals(before, PackRules.readManifest(cur))
    }

    @Test fun badListsAreRefused() {
        val cur = tmp("pack")
        val pic = web.files.keys.first()
        val other = link.replace(Regex("""/[a-z0-9]{20,40}/manifest"""), "/zzzzzzzzzzzzzzzzzzzzzzzz/manifest")
        for (bad in listOf(
            webText.replace("dilo-dreamlive-cloud", "dilo-dreamlive-pack"),
            webText.replace("\"v\": 1", "\"v\": 2"),
            webText.replace("https://${CloudRules.HOST}", "https://evil.example"),               // pictures from elsewhere
            webText.replace(CloudRules.folderOf(link)!!, CloudRules.folderOf(other)!!),           // another person's folder
            webText.replace("\"$pic\":", "\"img/other-lock.jpg\":"),                              // list doesn't match
            webText.replace("Asia/Kolkata", "Mars/Base"),
            "not json",
        )) assertFailsWith<PackError>(bad.take(60)) { CloudSync.fetch(link, cur, tmp("stage"), Server(bad)) }
        // A picture that isn't a JPEG.
        val fake = object : Fetch { override fun get(url: String, maxBytes: Int) = if (url == link) webText.toByteArray() else "<html>".toByteArray() }
        assertFailsWith<PackError> { CloudSync.fetch(link, cur, tmp("stage"), fake) }
    }

    @Test fun noWallpaperDreamsInTheAccount() {
        val empty = """{"format":"dilo-dreamlive-cloud","v":1,"createdAt":"2026-12-22T06:00:00Z","size":{"w":1080,"h":2340},"dreams":[],"files":{},"self":null}"""
        val cur = tmp("pack")
        assertIs<SyncResult.Same>(CloudSync.fetch(link, cur, tmp("stage"), Server(empty)))
        CloudSync.fetch(link, cur.parentFile.resolve("x"), cur, Server())
        val r = assertIs<SyncResult.Updated>(CloudSync.fetch(link, cur, tmp("stage"), Server(empty)))
        assertNull(r.manifest) // the app then removes its pictures
    }

    @Test fun downloadsAreCappedWhileReading() {
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server.createContext("/ok") { it.sendResponseHeaders(200, 0); it.responseBody.use { o -> o.write(ByteArray(1000)) } }
        server.createContext("/big") { it.sendResponseHeaders(200, 0); it.responseBody.use { o -> repeat(100) { _ -> o.write(ByteArray(10_000)) } } }
        server.createContext("/gone") { it.sendResponseHeaders(400, -1); it.close() }
        server.createContext("/move") { it.responseHeaders.add("Location", "/ok"); it.sendResponseHeaders(302, -1); it.close() }
        server.start()
        try {
            val base = "http://127.0.0.1:${server.address.port}"
            val net = HttpFetch()
            assertEquals(1000, net.get("$base/ok", 2000).size)
            assertFailsWith<IOException> { net.get("$base/big", 50_000) }
            assertEquals(400, assertFailsWith<HttpStatus> { net.get("$base/gone", 1000) }.code)
            assertEquals(302, assertFailsWith<HttpStatus> { net.get("$base/move", 1000) }.code) // no redirects
        } finally { server.stop(0) }
    }

    @Test fun theStoredLinkRenewsItself() {
        assertNotNull(web.self)
        val r = CloudSync.fetch(link.replace(Regex("""token=.*$"""), "token=older"), tmp("pack"), tmp("stage"), Server())
        assertEquals(link, r.link)
    }
}
