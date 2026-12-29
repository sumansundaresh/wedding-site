package com.wedding.rsvp;

import java.util.List;

public record GuestInput(String id, String name, boolean child, boolean vegan, boolean glutenFree,
		String allergyNotes, List<String> eventIds) {
}
