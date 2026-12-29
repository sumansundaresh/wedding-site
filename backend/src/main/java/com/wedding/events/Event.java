package com.wedding.events;

import java.time.LocalDate;

/** The time is empty until it is confirmed. */
public record Event(String id, String name, LocalDate date, String time, String location, String food) {
}
