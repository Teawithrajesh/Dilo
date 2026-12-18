package com.dilowish.dreamlive.core

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

// "Days to go" for the wallpaper, worked out at draw time in the dream's own time zone (same rule as the website).

object Countdown {
    /** Whole days from today (in [zone]) to [targetDate]; null without a date. Negative = passed. */
    fun days(targetDate: String, zone: String, now: Instant): Long? {
        if (targetDate.isEmpty()) return null
        val z = runCatching { ZoneId.of(zone) }.getOrDefault(ZoneId.of("Asia/Kolkata"))
        return ChronoUnit.DAYS.between(now.atZone(z).toLocalDate(), LocalDate.parse(targetDate))
    }

    /** Indian digit grouping like the website (en-IN): 1234567 → "12,34,567". */
    fun indian(n: Long): String {
        val s = kotlin.math.abs(n).toString()
        if (s.length <= 3) return (if (n < 0) "-" else "") + s
        val last3 = s.takeLast(3)
        val rest = s.dropLast(3).reversed().chunked(2).joinToString(",").reversed()
        return (if (n < 0) "-" else "") + "$rest,$last3"
    }

    fun fill(tpl: String, days: Long): String =
        tpl.replace("{n}", indian(days)).replace("{DAYS}", if (days == 1L) "DAY" else "DAYS")

    /** The countdown lines to draw today: before the day, on the day, or nothing once it has passed. */
    fun lines(live: Live, days: Long?): List<Pair<CdItem, String>> = when {
        days == null || days < 0 -> emptyList()
        days == 0L -> live.today.map { it to it.tpl }
        else -> live.future.map { it to fill(it.tpl, days) }
    }
}
