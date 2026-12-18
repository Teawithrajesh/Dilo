package com.dilowish.dreamlive

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import com.dilowish.dreamlive.core.CdFont
import com.dilowish.dreamlive.core.Countdown
import com.dilowish.dreamlive.core.Live

/** Draws today's "days to go" onto the picture from the pack, with the same fonts as the website (OFL fonts). */
class Painter(private val ctx: Context) {
    private val faces = HashMap<String, Typeface>()

    private fun face(f: CdFont): Typeface = faces.getOrPut("${f.family}-${f.weight}-${f.italic}") {
        val (file, variable) = when (f.family) {
            "cinzel" -> "fonts/Cinzel.ttf" to true
            "playfair" -> "fonts/PlayfairDisplay.ttf" to true
            "spacemono" -> "fonts/SpaceMono-Bold.ttf" to false
            else -> "fonts/PlusJakartaSans.ttf" to true
        }
        runCatching {
            Typeface.Builder(ctx.assets, file).apply { if (variable) setFontVariationSettings("'wght' ${f.weight}") }.setWeight(f.weight).setItalic(f.italic).build()
        }.getOrNull() ?: Typeface.DEFAULT_BOLD
    }

    /** Returns [base] itself when there is nothing to add (no date, or the day has passed). */
    fun compose(base: Bitmap, live: Live, days: Long?): Bitmap {
        val lines = Countdown.lines(live, days)
        if (lines.isEmpty()) return base
        val out = base.copy(Bitmap.Config.ARGB_8888, true)
        val c = Canvas(out)
        val w = out.width.toFloat()
        val h = out.height.toFloat()
        for ((item, text) in lines) {
            val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                typeface = face(item.font)
                textSize = (item.font.size * w).toFloat()
                color = Color.parseColor(item.color)
                textAlign = if (item.align == "center") Paint.Align.CENTER else Paint.Align.LEFT
                letterSpacing = if (textSize > 0f) (item.spacing * w).toFloat() / textSize else 0f
                if (item.shadow > 0) setShadowLayer((item.shadow * w).toFloat(), 0f, 0f, 0x73000000)
            }
            // The website draws from the top of the text; Android draws from the baseline.
            c.drawText(text, (item.x * w).toFloat(), (item.y * h).toFloat() - p.fontMetrics.ascent, p)
        }
        return out
    }
}
