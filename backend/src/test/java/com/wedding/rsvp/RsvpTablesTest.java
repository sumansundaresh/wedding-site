package com.wedding.rsvp;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import com.wedding.TestDatabase;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

/** Checks the rules the database enforces. Each test's changes are undone afterwards. */
@Import(TestDatabase.class)
@SpringBootTest
@Transactional
class RsvpTablesTest {

	@Autowired
	JdbcClient db;

	long partyId;

	@BeforeEach
	void addPartyWithThreeSeatsThatHasReplied() {
		partyId = addPartyThatHasReplied(3);
	}

	@Test
	void namesWhoIsComingToEachEvent() {
		long asha = addGuest(partyId, 1, "Asha");
		long ravi = addGuest(partyId, 2, "Ravi");
		attend(asha, partyId, "welcome-dinner");
		attend(asha, partyId, "ceremony");
		attend(ravi, partyId, "ceremony");

		assertThat(namesAt("welcome-dinner")).containsExactly("Asha");
		assertThat(namesAt("ceremony")).containsExactly("Asha", "Ravi");
	}

	@Test
	void aPartyCanDecline() {
		addGuest(partyId, 1, "Asha");

		assertThat(namesAt("ceremony")).isEmpty();
	}

	@Test
	void aPartyCannotNameMorePeopleThanItsSeats() {
		addGuest(partyId, 1, "Asha");
		addGuest(partyId, 2, "Ravi");
		addGuest(partyId, 3, "Mia");

		assertThatThrownBy(() -> addGuest(partyId, 4, "Surprise guest"))
			.hasMessageContaining("guest_within_seat_limit");
	}

	@Test
	void twoPeopleCannotShareASeat() {
		addGuest(partyId, 1, "Asha");

		assertThatThrownBy(() -> addGuest(partyId, 1, "Surprise guest")).hasMessageContaining("one_guest_per_seat");
	}

	@Test
	void everyGuestNeedsAName() {
		assertThatThrownBy(() -> addGuest(partyId, 1, " ")).hasMessageContaining("guest_name_check");
	}

	@Test
	void raisingTheSeatLimitMakesRoomForAnotherGuest() {
		addGuest(partyId, 1, "Asha");
		changeSeatLimit(4);

		addGuest(partyId, 4, "Mia");
	}

	@Test
	void theSeatLimitCannotDropBelowThePeopleNamed() {
		addGuest(partyId, 1, "Asha");
		addGuest(partyId, 2, "Ravi");

		assertThatThrownBy(() -> changeSeatLimit(1)).hasMessageContaining("guest_within_seat_limit");
	}

	@Test
	void aGuestCannotBeCountedTwiceAtAnEvent() {
		long asha = addGuest(partyId, 1, "Asha");
		attend(asha, partyId, "ceremony");

		assertThatThrownBy(() -> attend(asha, partyId, "ceremony")).hasMessageContaining("attendance_pkey");
	}

	@Test
	void aGuestCannotAttendUnderAnotherParty() {
		long asha = addGuest(partyId, 1, "Asha");
		long otherParty = addPartyThatHasReplied(2);

		assertThatThrownBy(() -> attend(asha, otherParty, "ceremony"))
			.hasMessageContaining("attendance_guest_id_party_id_fkey");
	}

	@Test
	void removingAGuestRemovesTheirAttendance() {
		long asha = addGuest(partyId, 1, "Asha");
		attend(asha, partyId, "ceremony");

		db.sql("DELETE FROM guest WHERE id = ?").param(asha).update();

		assertThat(namesAt("ceremony")).isEmpty();
		assertThat(db.sql("SELECT count(*) FROM attendance WHERE guest_id = ?")
			.param(asha)
			.query(Integer.class)
			.single()).isZero();
	}

	private long addPartyThatHasReplied(int seats) {
		long id = db.sql("INSERT INTO party (name, invitee_name, seat_limit) VALUES ('Test family', 'Asha', ?) RETURNING id")
			.param(seats)
			.query(Long.class)
			.single();
		db.sql("INSERT INTO rsvp (party_id, seat_limit) VALUES (?, ?)").param(id).param(seats).update();
		db.sql("INSERT INTO rsvp_event (party_id, event_id) VALUES (?, 'welcome-dinner'), (?, 'ceremony')")
			.param(id)
			.param(id)
			.update();
		return id;
	}

	private long addGuest(long party, int seat, String name) {
		return db.sql("""
				INSERT INTO guest (party_id, seat_limit, seat_number, name)
				SELECT party_id, seat_limit, :seat, :name FROM rsvp WHERE party_id = :party
				RETURNING id
				""").param("seat", seat).param("name", name).param("party", party).query(Long.class).single();
	}

	private void attend(long guest, long party, String event) {
		db.sql("INSERT INTO attendance (guest_id, party_id, event_id) VALUES (?, ?, ?)")
			.param(guest)
			.param(party)
			.param(event)
			.update();
	}

	private void changeSeatLimit(int seats) {
		db.sql("UPDATE party SET seat_limit = ? WHERE id = ?").param(seats).param(partyId).update();
	}

	private List<String> namesAt(String event) {
		return db.sql("""
				SELECT guest.name FROM attendance JOIN guest ON guest.id = attendance.guest_id
				WHERE attendance.party_id = ? AND attendance.event_id = ? ORDER BY guest.seat_number
				""").param(partyId).param(event).query(String.class).list();
	}

}
