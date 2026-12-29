package com.wedding.rsvp;

import java.util.List;

public record Reply(String hotelId, List<Guest> guests, List<String> shuttleEventIds) {
}
