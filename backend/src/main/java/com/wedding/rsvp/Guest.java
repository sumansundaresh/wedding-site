package com.wedding.rsvp;

import java.util.List;

public record Guest(long id, String name, boolean child, boolean vegan, boolean glutenFree, String allergyNotes,
		List<String> eventIds) {
}
