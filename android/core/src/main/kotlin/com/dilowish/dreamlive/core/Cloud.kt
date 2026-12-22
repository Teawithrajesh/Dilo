package com.dilowish.dreamlive.core

import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.net.URLDecoder
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

// DreamLive step 7b (22 Dec 2026): the app gets its wallpaper pictures from the person's DILO account
// (website: lib/dreamlive/wall.ts, storage rules: supabase/migrations/0019_dreamlive_wall.sql).
// dilowish.com gives the app a LINK: a signed link to <user id>/<link id>/manifest.json in DILO's private
// "dreamlive-wall" storage. The manifest is the pack manifest + "files" (a signed link to every picture) + "self"
// (a fresh link to the manifest, so the app's link renews itself). No password, no account data in the app.
// It comes from outside, so it is checked like a pack: only https links to DILO's own storage, only pictures of
// this link's folder, sizes counted while reading, the same manifest rules as the .zip pack. Anything unexpected =
// nothing changes: the app keeps the pictures it has ("last known good").

@Serializable data class CloudManifest(
    val format: String, val v: Int, val createdAt: String, val size: PackSize, val dreams: List<PackDream>,
    val files: Map<String, String>, val self: String? = null,
) {
    fun asPack() = Manifest(PackRules.FORMAT, 1, createdAt, size, dreams)
}

/** The server said the link no longer works (disconnected on the website, or too old). */
class LinkGone : Exception("This link no longer works.")

/** An HTTP answer other than 200. */
class HttpStatus(val code: Int) : IOException("HTTP $code")

/** Downloads [url], at most [maxBytes]. Throws [HttpStatus] or IOException. */
fun interface Fetch { fun get(url: String, maxBytes: Int): ByteArray }

object CloudRules {
    const val FORMAT = "dilo-dreamlive-cloud"
    /** DILO's Supabase project, the same as config/public-supabase.json (a test checks it). */
    const val HOST = "ieaczkseiggwyaetjcdd.supabase.co"
    const val MAX_MANIFEST_BYTES = 256 * 1024
    /** The storage bucket allows 300 KB per file (0019). */
    const val MAX_PICTURE_BYTES = 300 * 1024
    private const val MAX_LINK_CHARS = 4096
    private const val SIGNED = "https://$HOST/storage/v1/object/sign/dreamlive-wall/"
    private val FOLDER = Regex("""^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[a-z0-9]{20,40}/$""")
    private val TOKEN = Regex("""^[A-Za-z0-9._-]{1,2048}$""")
    private val json = Json { ignoreUnknownKeys = true }

    /** (path in the bucket, token) of a signed DILO storage link, or null. Nothing else may be in the link. */
    private fun signed(url: String): String? {
        if (url.length > MAX_LINK_CHARS || !url.startsWith(SIGNED)) return null
        val rest = url.substring(SIGNED.length)
        val q = rest.indexOf("?token=")
        if (q <= 0 || !TOKEN.matches(rest.substring(q + 7))) return null
        val path = rest.substring(0, q)
        return if (path.contains("..") || path.contains("//") || path.contains("%") || path.contains("\\")) null else path
    }

    /** The link folder ("<user>/<link>/") of a manifest link, or null if it is not one. */
    fun folderOf(manifestUrl: String): String? {
        val p = signed(manifestUrl) ?: return null
        if (!p.endsWith("/manifest.json")) return null
        return p.removeSuffix("manifest.json").takeIf { FOLDER.matches(it) }
    }

    /**
     * A link from dilowish.com ("dilodreamlive://connect?m=<manifest link>", or the manifest link itself, e.g. pasted).
     * Returns the manifest link, or null if this is not a DreamLive link.
     */
    fun manifestLink(text: String): String? {
        val t = text.trim()
        if (t.length > MAX_LINK_CHARS * 2) return null
        val url = if (t.startsWith("dilodreamlive://")) {
            val u = runCatching { URI(t) }.getOrNull() ?: return null
            if (u.scheme != "dilodreamlive" || u.host != "connect") return null
            val m = u.rawQuery?.split('&')?.singleOrNull { it.startsWith("m=") } ?: return null
            runCatching { URLDecoder.decode(m.substring(2), "UTF-8") }.getOrNull() ?: return null
        } else t
        return url.takeIf { folderOf(it) != null }
    }

    /** Reads and checks the manifest of the link folder [folder]. */
    fun parse(text: String, folder: String): CloudManifest {
        val m = try { json.decodeFromString<CloudManifest>(text) } catch (e: Exception) { throw PackError("The list of pictures from your account can't be read.") }
        if (m.format != FORMAT) throw PackError("This is not a DreamLive list of pictures.")
        if (m.v != 1) throw PackError("Please update the DreamLive app: the website sent something newer.")
        if (m.files.size > PackRules.MAX_DREAMS * 2) throw PackError("Too many pictures.")
        for ((name, url) in m.files) {
            if (name == "manifest.json" || !PackRules.NAME.matches(name)) throw PackError("Unexpected picture name.")
            if (signed(url) != folder + name) throw PackError("A picture link is not from your DILO account.")
        }
        if (m.self != null && folderOf(m.self) != folder) throw PackError("A link in the list is not from this connection.")
        if (m.dreams.isEmpty()) { if (m.files.isNotEmpty()) throw PackError("Pictures without dreams."); return m }
        PackRules.check(m.asPack(), m.files.keys)
        if (m.dreams.flatMap { listOf(it.lock.image, it.home.image) }.toSet() != m.files.keys) throw PackError("The list of pictures doesn't match.")
        return m
    }
}

/** What a sync found. [link] = the link to keep (the website's fresh one when it sent one). */
sealed class SyncResult {
    abstract val link: String
    /** Nothing new: the app already has exactly these dreams. */
    data class Same(override val link: String) : SyncResult()
    /** New pictures are in the staging folder ([manifest] = null: the account has no wallpaper dreams now). */
    data class Updated(override val link: String, val manifest: Manifest?, val downloaded: Int, val reused: Int) : SyncResult()
}

object CloudSync {
    private val json = Json { ignoreUnknownKeys = true }

    /**
     * Gets what the account has now. New pictures go into [staging] (must be empty or missing); a picture with the
     * same name in [current] (the pictures in use) is copied, not downloaded (a changed picture gets a new name).
     * Throws [LinkGone], [PackError] or IOException; then [current] is untouched.
     */
    fun fetch(link: String, current: File, staging: File, net: Fetch): SyncResult {
        val folder = CloudRules.folderOf(link) ?: throw PackError("This is not a DreamLive link.")
        val text = try { net.get(link, CloudRules.MAX_MANIFEST_BYTES) } catch (e: HttpStatus) {
            if (e.code in 400..404) throw LinkGone() else throw e
        }
        val m = CloudRules.parse(text.decodeToString(), folder)
        val next = m.self ?: link
        val now = runCatching { PackRules.readManifest(current) }.getOrNull()
        if (m.dreams.isEmpty()) return if (now == null) SyncResult.Same(next) else SyncResult.Updated(next, null, 0, 0)
        if (now != null && now.size == m.size && now.dreams == m.dreams) return SyncResult.Same(next)

        if (staging.exists() && staging.listFiles()?.isNotEmpty() == true) throw PackError("Internal: target folder is not empty.")
        File(staging, "img").mkdirs()
        var got = 0
        var reused = 0
        for ((name, url) in m.files) {
            val out = File(staging, name)
            if (!out.canonicalPath.startsWith(staging.canonicalPath + File.separator)) throw PackError("Unsafe file name: $name")
            val old = File(current, name)
            if (old.isFile && old.length() in 3..CloudRules.MAX_PICTURE_BYTES.toLong()) { old.copyTo(out); reused++ } else {
                val bytes = try { net.get(url, CloudRules.MAX_PICTURE_BYTES) } catch (e: HttpStatus) { throw IOException("A picture could not be downloaded (HTTP ${e.code}).") }
                out.writeBytes(bytes); got++
            }
            if (!PackRules.isJpeg(out)) throw PackError("Not a JPEG picture: $name")
        }
        File(staging, "manifest.json").writeText(json.encodeToString(m.asPack()))
        return SyncResult.Updated(next, PackRules.readManifest(staging), got, reused)
    }
}

/** The app's downloads: https only (the link checks), no redirects, no cache, size counted while reading. */
class HttpFetch(private val connectMs: Int = 15_000, private val readMs: Int = 20_000) : Fetch {
    override fun get(url: String, maxBytes: Int): ByteArray {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = connectMs
        c.readTimeout = readMs
        c.instanceFollowRedirects = false
        c.useCaches = false
        try {
            val code = c.responseCode
            if (code != 200) throw HttpStatus(code)
            c.inputStream.use { s ->
                val out = ByteArrayOutputStream()
                val buf = ByteArray(16 * 1024)
                while (true) {
                    val r = s.read(buf)
                    if (r < 0) break
                    if (out.size() + r > maxBytes) throw IOException("The download is too big.")
                    out.write(buf, 0, r)
                }
                return out.toByteArray()
            }
        } finally { c.disconnect() }
    }
}
