package com.wedding.rsvp;

import java.util.List;

public record RsvpInput(String hotelId, List<GuestInput> guests, List<String> shuttleEventIds) {
}
