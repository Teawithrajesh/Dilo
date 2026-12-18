package com.dilowish.dreamlive

import android.content.Context
import android.graphics.BitmapFactory
import com.dilowish.dreamlive.core.Manifest
import com.dilowish.dreamlive.core.PackError
import com.dilowish.dreamlive.core.PackRules
import java.io.File
import java.io.InputStream

/** The imported pack lives in the app's private folder. A new pack replaces the old one only if it is fully valid. */
object PackStore {
    fun dir(ctx: Context) = File(ctx.filesDir, "pack")

    fun load(ctx: Context): Manifest? = runCatching { PackRules.readManifest(dir(ctx)) }.getOrNull()

    fun import(ctx: Context, input: InputStream): Manifest {
        val tmp = File(ctx.filesDir, "pack-new").apply { deleteRecursively() }
        try {
            val m = PackRules.unpack(input, tmp)
            // Decode every picture once, so a broken or fake image is refused now, not on the lock screen.
            for (d in m.dreams) for (v in listOf(d.lock, d.home)) {
                val o = BitmapFactory.Options().apply { inSampleSize = 8 }
                val b = BitmapFactory.decodeFile(File(tmp, v.image).path, o) ?: throw PackError("A picture in the pack can't be opened.")
                b.recycle()
            }
            val cur = dir(ctx)
            val old = File(ctx.filesDir, "pack-old").apply { deleteRecursively() }
            if (cur.exists() && !cur.renameTo(old)) throw PackError("Couldn't replace the old pack.")
            if (!tmp.renameTo(cur)) { old.renameTo(cur); throw PackError("Couldn't save the pack.") }
            old.deleteRecursively()
            return m
        } catch (e: Exception) {
            tmp.deleteRecursively()
            throw e
        }
    }
}
