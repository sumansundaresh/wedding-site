package com.wedding.rsvp;

import java.time.LocalDate;
import java.util.List;

public record Invitation(String partyName, String inviteeName, int seatLimit, LocalDate rsvpDeadline,
		boolean canReply, List<Hotel> hotels, Reply reply, Integer catSittingWeeks, String zelle) {
}
