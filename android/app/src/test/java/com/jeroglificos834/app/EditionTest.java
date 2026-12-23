package com.jeroglificos834.app;

import static org.junit.Assert.assertEquals;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import org.junit.Test;

public class EditionTest {

    private static ZonedDateTime madrid(int month, int day, int hour, int minute) {
        return ZonedDateTime.of(2027, month, day, hour, minute, 0, 0, ZoneId.of("Europe/Madrid"));
    }

    @Test
    public void changesAt834() {
        assertEquals(LocalDate.of(2027, 1, 9), Edition.at(madrid(1, 10, 8, 33)));
        assertEquals(LocalDate.of(2027, 1, 10), Edition.at(madrid(1, 10, 8, 34)));
    }

    @Test
    public void countsFromTheFirstEdition() {
        assertEquals(0, Edition.number(LocalDate.of(2026, 12, 16)));
        assertEquals(7, Edition.number(LocalDate.of(2026, 12, 23)));
        assertEquals(0, Edition.number(LocalDate.of(2020, 1, 1)));
    }

    @Test
    public void nextReleaseStaysAt834WhenTheClocksChange() {
        assertEquals(madrid(3, 28, 8, 34), Edition.next(madrid(3, 27, 12, 0)));
        assertEquals(madrid(1, 10, 8, 34), Edition.next(madrid(1, 10, 0, 5)));
    }
}
