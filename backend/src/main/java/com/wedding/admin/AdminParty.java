package com.wedding.admin;

import java.time.LocalDate;

import com.wedding.rsvp.Invitation;

/** Everything an admin sees about a party. Called "Party" in the GraphQL schema. */
public record AdminParty(long id, String name, String inviteeName, String email, int seatLimit, String linkCode,
		LocalDate linkSharedOn, String note, Invitation invitation) {
}
