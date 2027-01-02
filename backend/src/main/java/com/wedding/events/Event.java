package com.wedding.events;

import java.time.LocalDate;

/** The time and dress code are empty until they are confirmed. */
public record Event(String id, String name, LocalDate date, String time, String location, String food,
		String dressCode) {
}
