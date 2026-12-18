package com.dilowish.dreamlive.core

import java.io.File
import java.io.InputStream
import java.time.LocalDate
import java.time.ZoneId
import java.util.zip.ZipInputStream
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

// The wallpaper pack made by dilowish.com/dreamlive (lib/dreamlive/pack.ts). It comes from outside the app,
// so every part is checked: file names, file count, sizes (counted while reading, not trusted from the zip),
// picture type, and every value in manifest.json. Anything unexpected = the whole pack is refused.

@Serializable data class CdFont(val family: String, val weight: Int, val italic: Boolean, val size: Double)
@Serializable data class CdItem(
    val tpl: String, val x: Double, val y: Double, val align: String, val font: CdFont,
    val color: String, val spacing: Double, val shadow: Double,
)
@Serializable data class Live(val future: List<CdItem> = emptyList(), val today: List<CdItem> = emptyList())
@Serializable data class Variant(val image: String, val countdown: Live)
@Serializable data class PackDream(
    val id: String, val title: String, val version: Int, val targetDate: String, val timezone: String,
    val lock: Variant, val home: Variant,
)
@Serializable data class PackSize(val w: Int, val h: Int)
@Serializable data class Manifest(val format: String, val v: Int, val createdAt: String, val size: PackSize, val dreams: List<PackDream>)

class PackError(message: String) : Exception(message)

object PackRules {
    const val FORMAT = "dilo-dreamlive-pack"
    const val MAX_DREAMS = 20
    const val MAX_FILES = 1 + MAX_DREAMS * 2
    const val MAX_FILE_BYTES = 12L * 1024 * 1024
    const val MAX_TOTAL_BYTES = 120L * 1024 * 1024
    const val MAX_MANIFEST_BYTES = 512L * 1024
    val NAME = Regex("""^(manifest\.json|img/[A-Za-z0-9_-]{1,64}-(lock|home)\.jpg)$""")
    val TEMPLATES = setOf("{n}", "{DAYS} TO GO", "{n} {DAYS} TO GO", "TODAY IS THE DAY")
    val FAMILIES = setOf("cinzel", "playfair", "spacemono", "jakarta", "cormorant", "vibes")
    private val COLOR = Regex("""^#[0-9a-fA-F]{6}$""")
    private val DATE = Regex("""^\d{4}-\d{2}-\d{2}$""")
    private val json = Json { ignoreUnknownKeys = true }

    /** Reads the pack into [dest] (which must be empty or missing). Returns the checked manifest. */
    fun unpack(input: InputStream, dest: File): Manifest {
        if (dest.exists() && (dest.listFiles()?.isNotEmpty() == true)) throw PackError("Internal: target folder is not empty.")
        dest.mkdirs()
        val seen = HashSet<String>()
        var total = 0L
        ZipInputStream(input.buffered()).use { zip ->
            while (true) {
                val e = zip.nextEntry ?: break
                val name = e.name
                if (e.isDirectory) { if (name == "img/") continue else throw PackError("Unexpected folder in the pack: $name") }
                if (!NAME.matches(name)) throw PackError("Unexpected file in the pack: ${name.take(80)}")
                if (!seen.add(name)) throw PackError("The pack has the same file twice: $name")
                if (seen.size > MAX_FILES) throw PackError("The pack has too many files.")
                val cap = if (name == "manifest.json") MAX_MANIFEST_BYTES else MAX_FILE_BYTES
                val out = File(dest, name)
                // The regex already forbids "..", "/" at the start and "\"; this is a second lock.
                if (!out.canonicalPath.startsWith(dest.canonicalPath + File.separator)) throw PackError("Unsafe file name: $name")
                out.parentFile?.mkdirs()
                var n = 0L
                out.outputStream().use { o ->
                    val buf = ByteArray(64 * 1024)
                    while (true) {
                        val r = zip.read(buf)
                        if (r < 0) break
                        n += r; total += r
                        if (n > cap) throw PackError("A file in the pack is too big: $name")
                        if (total > MAX_TOTAL_BYTES) throw PackError("The pack is too big.")
                        o.write(buf, 0, r)
                    }
                }
                if (name.endsWith(".jpg") && !isJpeg(out)) throw PackError("Not a JPEG picture: $name")
            }
        }
        if ("manifest.json" !in seen) throw PackError("This is not a DreamLive pack (no manifest.json).")
        val m = try { json.decodeFromString<Manifest>(File(dest, "manifest.json").readText()) } catch (e: Exception) { throw PackError("manifest.json can't be read.") }
        check(m, seen)
        return m
    }

    /** Reads an already-unpacked pack again (the wallpaper does this), checking it the same way. */
    fun readManifest(dir: File): Manifest {
        val files = dir.resolve("img").listFiles()?.map { "img/${it.name}" }?.toSet().orEmpty()
        val m = try { json.decodeFromString<Manifest>(File(dir, "manifest.json").readText()) } catch (e: Exception) { throw PackError("manifest.json can't be read.") }
        check(m, files)
        return m
    }

    private fun isJpeg(f: File): Boolean = f.inputStream().use { s ->
        val b = ByteArray(3); s.read(b) == 3 && b[0] == 0xFF.toByte() && b[1] == 0xD8.toByte() && b[2] == 0xFF.toByte()
    }

    /** Checks every value in the manifest. Public for tests. */
    fun check(m: Manifest, files: Set<String>) {
        if (m.format != FORMAT || m.v != 1) throw PackError("This pack is from a newer or different version.")
        if (m.size.w !in 320..4096 || m.size.h !in 320..8192) throw PackError("Bad picture size in the pack.")
        if (m.dreams.isEmpty()) throw PackError("The pack has no dreams.")
        if (m.dreams.size > MAX_DREAMS) throw PackError("The pack has too many dreams.")
        val ids = HashSet<String>()
        for (d in m.dreams) {
            if (!Regex("""^[A-Za-z0-9_-]{1,64}$""").matches(d.id) || !ids.add(d.id)) throw PackError("Bad dream id.")
            if (d.title.length > 200) throw PackError("A title is too long.")
            if (d.targetDate.isNotEmpty() && (!DATE.matches(d.targetDate) || runCatching { LocalDate.parse(d.targetDate) }.isFailure)) throw PackError("Bad date for ${d.title}.")
            if (runCatching { ZoneId.of(d.timezone) }.isFailure) throw PackError("Bad time zone for ${d.title}.")
            for (v in listOf(d.lock, d.home)) {
                if (v.image !in files) throw PackError("A picture is missing: ${v.image}")
                for (it in v.countdown.future + v.countdown.today) checkItem(it)
                if (v.countdown.future.size > 3 || v.countdown.today.size > 3) throw PackError("Bad countdown.")
            }
        }
    }

    private fun checkItem(i: CdItem) {
        val ok = i.tpl in TEMPLATES && i.x in 0.0..1.0 && i.y in 0.0..1.0 && i.align in setOf("left", "center") &&
            i.font.family in FAMILIES && i.font.weight in 100..900 && i.font.size in 0.005..0.5 &&
            COLOR.matches(i.color) && i.spacing in 0.0..0.05 && i.shadow in 0.0..0.05
        if (!ok) throw PackError("Bad countdown style in the pack.")
    }
}
