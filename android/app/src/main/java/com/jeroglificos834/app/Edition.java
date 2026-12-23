package com.jeroglificos834.app;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;

/** The same calendar as the game: a new puzzle every day at 8:34, local time. */
final class Edition {

    private static final LocalTime RELEASE = LocalTime.of(8, 34);
    private static final LocalDate EPOCH = LocalDate.of(2026, 12, 16);

    private Edition() {}

    static LocalDate at(ZonedDateTime now) {
        LocalDate day = now.toLocalDate();
        return now.toLocalTime().isBefore(RELEASE) ? day.minusDays(1) : day;
    }

    static int number(LocalDate edition) {
        return (int) Math.max(0, ChronoUnit.DAYS.between(EPOCH, edition));
    }

    static ZonedDateTime next(ZonedDateTime now) {
        return at(now).plusDays(1).atTime(RELEASE).atZone(now.getZone());
    }
}
