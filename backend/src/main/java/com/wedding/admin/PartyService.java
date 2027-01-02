package com.wedding.admin;

import static com.wedding.Rules.require;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.netflix.graphql.dgs.exceptions.DgsBadRequestException;
import com.wedding.WeddingProperties;
import com.wedding.rsvp.Invitation;
import com.wedding.rsvp.RsvpService;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Manages the guest list. Only called by AdminDataFetcher, which checks for an admin. */
@Service
public class PartyService {

	private static final int MAX_TEXT_LENGTH = 200;

	private static final int MAX_NOTE_LENGTH = 500;

	private static final int MAX_SEATS = 50;

	private static final int MAX_IMPORT = 500;

	private final JdbcClient db;

	private final RsvpService rsvps;

	private final WeddingProperties wedding;

	public PartyService(JdbcClient db, RsvpService rsvps, WeddingProperties wedding) {
		this.db = db;
		this.rsvps = rsvps;
		this.wedding = wedding;
	}

	@Transactional(readOnly = true)
	public List<AdminParty> findAll() {
		Map<Long, Invitation> invitations = rsvps.findAllInvitations();
		return db.sql("""
				SELECT id, name, invitee_name, email, seat_limit, admin_note, link_code, link_shared_on
				FROM party ORDER BY lower(name), id
				""")
			.query((row, n) -> new AdminParty(row.getLong("id"), row.getString("name"), row.getString("invitee_name"),
					row.getString("email"), row.getInt("seat_limit"), row.getString("link_code"),
					row.getObject("link_shared_on", LocalDate.class), row.getString("admin_note"), invitations.get(row.getLong("id"))))
			.list();
	}

	public AdminParty find(long id) {
		return findAll().stream().filter(party -> party.id() == id).findFirst().orElseThrow(PartyService::notFound);
	}

	public long add(PartyInput input) {
		check(input);
		return db.sql("""
				INSERT INTO party (name, invitee_name, email, seat_limit, admin_note)
				VALUES (:name, :invitee, :email, :seats, :note) RETURNING id
				""")
			.param("name", input.name().strip())
			.param("invitee", input.inviteeName().strip())
			.param("email", blankToNull(input.email()))
			.param("note", blankToNull(input.note()))
			.param("seats", input.seatLimit())
			.query(Long.class)
			.single();
	}

	/** Adds every party or, if one has a problem, none of them. */
	@Transactional
	public int addAll(List<PartyInput> inputs) {
		require(!inputs.isEmpty() && inputs.size() <= MAX_IMPORT, "Please choose between 1 and 500 parties.");
		for (PartyInput input : inputs) {
			try {
				add(input);
			}
			catch (DgsBadRequestException problem) {
				throw new DgsBadRequestException(input.name() + ": " + problem.getMessage());
			}
		}
		return inputs.size();
	}

	@Transactional
	public void update(long id, PartyInput input) {
		check(input);
		lock(id);
		moveGuestsToFirstSeats(id, input.seatLimit());
		db.sql("""
				UPDATE party SET name = :name, invitee_name = :invitee, email = :email, seat_limit = :seats,
				    admin_note = :note
				WHERE id = :id
				""")
			.param("name", input.name().strip())
			.param("invitee", input.inviteeName().strip())
			.param("email", blankToNull(input.email()))
			.param("note", blankToNull(input.note()))
			.param("seats", input.seatLimit())
			.param("id", id)
			.update();
	}

	public boolean delete(long id) {
		return db.sql("DELETE FROM party WHERE id = ?").param(id).update() == 1;
	}

	/** Links never change by themselves. This is for one that was shared with the wrong person. */
	public void replaceLink(long id) {
		// DEFAULT makes the database create a new random code, as it does for a new party.
		// Nobody has been sent the new link yet.
		if (db.sql("UPDATE party SET link_code = DEFAULT, link_shared_on = NULL WHERE id = ?").param(id).update() == 0) {
			throw notFound();
		}
	}

	/**
	 * Records that the party was sent this link today, or undoes that. The link must still be the
	 * current one, because another admin may have replaced it in the meantime.
	 */
	public void setLinkShared(long id, String linkCode, boolean shared) {
		// Ticking it again keeps the first date.
		int found = db.sql("""
				UPDATE party SET link_shared_on = CASE WHEN :shared THEN coalesce(link_shared_on, :today) END
				WHERE id = :id AND link_code = :code
				""")
			.param("shared", shared)
			.param("today", LocalDate.now(wedding.timeZone()))
			.param("id", id)
			.param("code", linkCode)
			.update();
		require(found == 1, "This link has been replaced. Please refresh the page and send the new one.");
	}

	/** Removing a guest can leave an empty seat, so close any gaps before lowering the limit. */
	private void moveGuestsToFirstSeats(long partyId, int seatLimit) {
		List<Long> guestIds = db.sql("SELECT id FROM guest WHERE party_id = ? ORDER BY seat_number")
			.param(partyId)
			.query(Long.class)
			.list();
		require(guestIds.size() <= seatLimit, "This party's reply already names " + guestIds.size()
				+ " people. Remove someone from the reply first.");
		for (int i = 0; i < guestIds.size(); i++) {
			db.sql("UPDATE guest SET seat_number = ? WHERE id = ?").param(i + 1).param(guestIds.get(i)).update();
		}
	}

	private void lock(long id) {
		db.sql("SELECT id FROM party WHERE id = ? FOR UPDATE")
			.param(id)
			.query(Long.class)
			.optional()
			.orElseThrow(PartyService::notFound);
	}

	private static void check(PartyInput input) {
		require(!input.name().isBlank(), "Please enter a party name.");
		require(!input.inviteeName().isBlank(), "Please enter who the invitation is issued to.");
		require(input.name().length() <= MAX_TEXT_LENGTH && input.inviteeName().length() <= 100,
				"Please shorten the name.");
		require(input.seatLimit() >= 1 && input.seatLimit() <= MAX_SEATS, "Seats must be between 1 and 50.");
		String email = blankToNull(input.email());
		require(email == null || (email.length() <= MAX_TEXT_LENGTH && email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")),
				"Please check the email address.");
		require(input.note() == null || input.note().length() <= MAX_NOTE_LENGTH, "Please shorten the note.");
	}

	private static String blankToNull(String text) {
		return text == null || text.isBlank() ? null : text.strip();
	}

	private static DgsBadRequestException notFound() {
		return new DgsBadRequestException("That party wasn't found.");
	}

}
