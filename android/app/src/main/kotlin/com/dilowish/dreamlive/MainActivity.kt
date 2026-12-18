package com.dilowish.dreamlive

import android.app.Activity
import android.app.AlertDialog
import android.app.WallpaperManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import java.text.DateFormat
import java.util.Date
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.CompoundButton
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import com.dilowish.dreamlive.core.Order
import com.dilowish.dreamlive.core.PackError
import com.dilowish.dreamlive.core.RotPrefs
import com.dilowish.dreamlive.core.Rotation

/**
 * The app screen (test version): import the pack made on dilowish.com/dreamlive, set the live wallpaper,
 * choose how often the dream changes. Everything stays on this phone; the app has no internet permission.
 */
class MainActivity : Activity() {
    private val prefs by lazy { Prefs(this) }
    private lateinit var status: TextView
    private lateinit var active: TextView
    private lateinit var list: TextView
    private lateinit var lockSwitch: Switch
    private lateinit var report: TextView
    private val navy = Color.rgb(10, 20, 64)
    private val gold = Color.rgb(255, 176, 0)

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    private fun text(s: String, size: Float = 16f, color: Int = Color.WHITE, bold: Boolean = false) = TextView(this).apply {
        this.text = s; textSize = size; setTextColor(color); if (bold) setTypeface(typeface, Typeface.BOLD)
        setPadding(0, dp(6), 0, dp(6))
    }
    private fun button(s: String, onClick: () -> Unit) = Button(this).apply {
        text = s; isAllCaps = false; minHeight = dp(48); setOnClickListener { onClick() }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = navy
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(24), dp(20), dp(32)) }
        col.addView(text("DILO DreamLive", 26f, bold = true))
        col.addView(text("सपनों की दीवार · test version", 15f, gold))
        status = text("", 15f); col.addView(status)
        active = text("", 15f, gold); col.addView(active)
        list = text("", 14f, Color.rgb(220, 220, 240)); col.addView(list)

        col.addView(button("1. Import wallpaper pack") { pick() })
        col.addView(text("Make the pack on dilowish.com/dreamlive (📱 Android app → Make wallpaper pack), then open it here.", 13f, Color.rgb(200, 200, 225)))
        col.addView(button("2. Set as my wallpaper") { setWallpaper() })
        col.addView(button("Next dream now") { next() })

        col.addView(text("Change the dream", 18f, bold = true).apply { setPadding(0, dp(18), 0, dp(4)) })
        val labels = mapOf(0 to "Every time the screen turns on", 5 to "At most every 5 minutes", 10 to "At most every 10 minutes",
            15 to "At most every 15 minutes", 30 to "At most every 30 minutes", 60 to "At most every hour", -1 to "Only when I tap “Next dream now”")
        val group = RadioGroup(this)
        for (m in RotPrefs.CHOICES) group.addView(RadioButton(this).apply {
            id = View.generateViewId(); text = labels[m]; setTextColor(Color.WHITE); minHeight = dp(44); tag = m
            isChecked = prefs.rot.minMinutes == m
        })
        group.setOnCheckedChangeListener { g, id ->
            (g.findViewById<RadioButton>(id)?.tag as? Int)?.let { prefs.rot = prefs.rot.copy(minMinutes = it); StaticLock.schedule(this) }
        }
        col.addView(group)
        @Suppress("DEPRECATION")
        col.addView(Switch(this).apply {
            text = "Random order"; setTextColor(Color.WHITE); minHeight = dp(48); isChecked = prefs.rot.order == Order.RANDOM
            setOnCheckedChangeListener { _: CompoundButton, on: Boolean -> prefs.rot = prefs.rot.copy(order = if (on) Order.RANDOM else Order.SEQUENTIAL) }
        })

        col.addView(text("Lock screen", 18f, bold = true).apply { setPadding(0, dp(18), 0, dp(4)) })
        col.addView(text("If your lock screen doesn't show DreamLive (some Samsung, Xiaomi and other phones), turn this on. " +
            "The app then puts a normal picture of your dream on the lock screen. It changes at most every 15 minutes " +
            "(or your choice above, if longer); Android decides the exact moment, and battery savers can delay it.", 13f, Color.rgb(200, 200, 225)))
        @Suppress("DEPRECATION")
        lockSwitch = Switch(this).apply {
            text = "Lock-screen picture mode"; setTextColor(Color.WHITE); minHeight = dp(48); isChecked = prefs.staticOn
            setOnCheckedChangeListener { b: CompoundButton, on: Boolean -> if (on != prefs.staticOn) { if (on) askLockMode(b) else { StaticLock.disable(this@MainActivity); refresh() } } }
        }
        col.addView(lockSwitch)

        col.addView(text("Phone report · फ़ोन रिपोर्ट", 18f, bold = true).apply { setPadding(0, dp(18), 0, dp(4)) })
        col.addView(text("Helps us test phones and battery. Only numbers: phone model, Android version and how much work " +
            "DreamLive did. No dream names, no pictures. Nothing is sent unless you share it.", 13f, Color.rgb(200, 200, 225)))
        report = text("", 13f, Color.rgb(220, 220, 240)).apply { setTextIsSelectable(true) }
        col.addView(report)
        col.addView(button("Share phone report") { shareReport() })
        col.addView(button("Start counting again") { Diag(this).reset(); refresh() })
        col.addView(text("Tested so far: Android emulators (Android 8 and Android 14) in our automatic tests. " +
            "Real phones: not yet — your phone report tells us.", 13f, gold))

        col.addView(text("Good to know", 18f, bold = true).apply { setPadding(0, dp(18), 0, dp(4)) })
        col.addView(text(
            "• The dream changes only when the screen turns on or you go back to the home screen. Nothing runs in the background (unless you turn on Lock-screen picture mode).\n" +
            "• “Days to go” is worked out again every time, so it is right every day.\n" +
            "• Some phones show their own lock-screen picture instead of a live wallpaper. Then use Lock-screen picture mode above.\n" +
            "• Private: your dreams stay on this phone. The app has no internet permission.\n" +
            "• DreamLive helps you picture your goals. It is not a promise that a dream will come true.", 13f, Color.rgb(200, 200, 225)))

        setContentView(ScrollView(this).apply { setBackgroundColor(navy); addView(col) })
        refresh()
        handle(intent)
    }

    override fun onResume() { super.onResume(); refresh() }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); handle(intent) }

    private fun handle(i: Intent?) {
        val uri: Uri? = when (i?.action) {
            Intent.ACTION_VIEW -> i.data
            Intent.ACTION_SEND -> if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
                else @Suppress("DEPRECATION") (i.getParcelableExtra(Intent.EXTRA_STREAM) as? Uri)
            else -> null
        }
        if (uri != null) importFrom(uri)
    }

    private fun pick() {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
            .putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream"))
        @Suppress("DEPRECATION") startActivityForResult(i, PICK)
    }

    @Deprecated("Activity result API needs AndroidX; the framework call is fine here.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        @Suppress("DEPRECATION") super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == PICK && resultCode == RESULT_OK) data?.data?.let { importFrom(it) }
    }

    private fun importFrom(uri: Uri) {
        status.text = "Importing…"
        Thread {
            val msg = try {
                val m = contentResolver.openInputStream(uri)?.use { PackStore.import(this, it) } ?: throw PackError("This file can't be opened.")
                prefs.newPack()
                if (prefs.staticOn) StaticLock.update(this, advance = false, force = true)
                "✓ Pack imported: ${m.dreams.size} ${if (m.dreams.size == 1) "dream" else "dreams"}."
            } catch (e: PackError) {
                "This pack can't be used: ${e.message}"
            } catch (e: Exception) {
                "This file couldn't be read. Make a new pack on dilowish.com/dreamlive."
            }
            runOnUiThread { refresh(); status.text = msg }
        }.start()
    }

    private fun setWallpaper() {
        val i = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
            .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, ComponentName(this, DreamWallpaperService::class.java))
        try { startActivity(i) } catch (e: ActivityNotFoundException) {
            try { startActivity(Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER)) } catch (e2: ActivityNotFoundException) {
                status.text = "This phone doesn't offer live wallpapers. Use the picture from dilowish.com/dreamlive instead."
            }
        }
    }

    private fun next() {
        val m = PackStore.load(this) ?: run { status.text = "Import a pack first."; return }
        prefs.state = Rotation.next(prefs.state, m.dreams.map { it.id }, System.currentTimeMillis(), prefs.rot.order)
        prefs.nudge()
        if (prefs.staticOn) StaticLock.updateAsync(this, advance = false)
        refresh()
    }

    /** Lock-screen picture mode replaces the person's lock-screen picture, so ask first. */
    private fun askLockMode(b: CompoundButton) {
        AlertDialog.Builder(this)
            .setTitle("Put your dream on the lock screen?")
            .setMessage("DreamLive will replace your current lock-screen picture. If you turn this off later, the lock screen " +
                "shows the same picture as your home screen (your old lock-screen picture is not kept).")
            .setPositiveButton("Turn on") { _, _ ->
                if (PackStore.load(this) == null) { status.text = "Import a pack first."; b.isChecked = false; return@setPositiveButton }
                StaticLock.enable(this); refresh()
            }
            .setNegativeButton("Cancel") { _, _ -> b.isChecked = false }
            .setOnCancelListener { b.isChecked = false }
            .show()
    }

    private fun reportText(): String {
        val d = Diag(this)
        val hours = (System.currentTimeMillis() - d.get(Diag.SINCE)) / 3_600_000.0
        val draws = d.get(Diag.DRAWS)
        val wm = WallpaperManager.getInstance(this)
        val liveOnLock = if (Build.VERSION.SDK_INT >= 34) (if (wm.getWallpaperInfo(WallpaperManager.FLAG_LOCK)?.packageName == packageName) "yes" else "no") else "unknown (Android 13 or older)"
        val job = StaticLock.scheduled(this)
        val version = runCatching { packageManager.getPackageInfo(packageName, 0).versionName }.getOrNull() ?: "?"
        return buildString {
            appendLine("DreamLive phone report (numbers only)")
            appendLine("App: $version")
            appendLine("Phone: ${Build.MANUFACTURER} ${Build.MODEL} · Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})")
            appendLine("DreamLive is the wallpaper: ${if (wm.wallpaperInfo?.packageName == packageName) "yes" else "no"}")
            appendLine("Live wallpaper on the lock screen: $liveOnLock")
            appendLine("Lock-screen picture mode: ${if (prefs.staticOn) "on" else "off"}" + (job?.let { " (check every ${it.intervalMillis / 60_000} min)" } ?: ""))
            appendLine("Dreams in the app: ${PackStore.load(this@MainActivity)?.dreams?.size ?: 0}")
            appendLine("Counting since ${DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT).format(Date(d.get(Diag.SINCE)))} (%.1f hours)".format(hours))
            appendLine("Screen-on / home events: ${d.get(Diag.VISIBLE)}")
            appendLine("Dream changes: ${d.get(Diag.CHANGES)}")
            appendLine("Pictures drawn: $draws · CPU time %.1f s".format(d.get(Diag.DRAW_MS) / 1000.0) + (if (draws > 0) " (about ${d.get(Diag.DRAW_MS) / draws} ms each)" else ""))
            appendLine("Lock-screen pictures set: ${d.get(Diag.LOCK_SETS)} · CPU time %.1f s · background checks: ${d.get(Diag.JOB_RUNS)}".format(d.get(Diag.LOCK_MS) / 1000.0))
            append("Last problem: ${d.lastProblem ?: "none"}")
        }
    }

    private fun shareReport() {
        val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, reportText())
        startActivity(Intent.createChooser(i, "Share phone report"))
    }

    private fun refresh() {
        val m = PackStore.load(this)
        status.text = if (m == null) "No dreams yet. Import your wallpaper pack." else "${m.dreams.size} ${if (m.dreams.size == 1) "dream" else "dreams"} in the app."
        list.text = m?.dreams?.joinToString("\n") { (if (it.id == prefs.state.lastId) "▶ " else "• ") + it.title } ?: ""
        val on = WallpaperManager.getInstance(this).wallpaperInfo?.packageName == packageName
        active.text = if (on) "✓ DreamLive is your wallpaper" else "DreamLive is not your wallpaper yet"
        active.gravity = Gravity.START
        if (lockSwitch.isChecked != prefs.staticOn) lockSwitch.isChecked = prefs.staticOn
        report.text = reportText()
    }

    companion object { private const val PICK = 41 }
}
