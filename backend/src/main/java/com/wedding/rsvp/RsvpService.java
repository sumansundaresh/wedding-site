package com.wedding.rsvp;

import static com.wedding.Rules.require;

import java.sql.Types;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collector;
import java.util.stream.Collectors;

import com.netflix.graphql.dgs.exceptions.DgsBadRequestException;
import com.wedding.WeddingProperties;
import com.wedding.events.Event;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Finds invitations and saves replies. Guest requests start from the party's code, and only that
 * party's rows are read or changed, so nobody can reach another party's information. The methods
 * that don't take a code are for admins, and are only called by code that checks for an admin.
 */
@Service
public class RsvpService {

	private static final int MAX_NAME_LENGTH = 100;

	private static final int MAX_ALLERGY_LENGTH = 500;

	private final JdbcClient db;

	private final WeddingProperties wedding;

	public RsvpService(JdbcClient db, WeddingProperties wedding) {
		this.db = db;
		this.wedding = wedding;
	}

	private record Party(long id, String name, String inviteeName, int seatLimit, Integer catSittingWeeks) {
	}

	@Transactional(readOnly = true)
	public Optional<Invitation> findInvitation(String code) {
		return findParty(code, "").map(this::toInvitation);
	}

	@Transactional
	public Invitation submit(String code, RsvpInput input) {
		// Locking the party's row makes two replies sent at once take turns.
		Party party = findParty(code, "FOR UPDATE")
			.orElseThrow(() -> new DgsBadRequestException("Your invitation wasn't found."));
		require(wedding.isRsvpOpen(), "The RSVP deadline has passed. Please contact the hosts to make a change.");
		save(party, input);
		return toInvitation(party);
	}

	/** Saves an offer to cat sit, or withdraws it if "weeks" is empty. The RSVP deadline doesn't apply. */
	@Transactional
	public Invitation offerCatSitting(String code, Integer weeks) {
		require(weeks == null || weeks == 1 || weeks == 2, "Please choose 1 or 2 weeks.");
		db.sql("UPDATE party SET cat_sitting_weeks = :weeks WHERE link_code = :code")
			.param("weeks", weeks, Types.INTEGER)
			.param("code", code)
			.update();
		return findInvitation(code).orElseThrow(() -> new DgsBadRequestException("Your invitation wasn't found."));
	}

	/** For admins: every party's invitation, by party id. */
	@Transactional(readOnly = true)
	public Map<Long, Invitation> findAllInvitations() {
		List<Party> parties = db.sql("SELECT id, name, invitee_name, seat_limit, cat_sitting_weeks FROM party")
			.query(Party.class)
			.list();
		Map<Long, Reply> replies = findReplies(parties.stream().map(Party::id).toList());
		return parties.stream()
			.collect(Collectors.toMap(Party::id, party -> toInvitation(party, replies.get(party.id()))));
	}

	/** For admins: saves a reply without a code, even after the deadline. */
	@Transactional
	public void submitForParty(long partyId, RsvpInput input) {
		Party party = db.sql("SELECT id, name, invitee_name, seat_limit, cat_sitting_weeks FROM party WHERE id = ? FOR UPDATE")
			.param(partyId)
			.query(Party.class)
			.optional()
			.orElseThrow(() -> new DgsBadRequestException("That party wasn't found."));
		save(party, input);
	}

	private void save(Party party, RsvpInput input) {
		check(party, input);

		db.sql("""
				INSERT INTO rsvp (party_id, seat_limit, hotel) VALUES (:party, :seats, :hotel)
				ON CONFLICT (party_id) DO UPDATE SET hotel = EXCLUDED.hotel, updated_at = now()
				""")
			.param("party", party.id())
			.param("seats", party.seatLimit())
			.param("hotel", input.hotelId())
			.update();
		saveEvents(party, input);
		saveGuests(party, input.guests());
	}

	private Optional<Party> findParty(String code, String lock) {
		return db.sql("""
				SELECT id, name, invitee_name, seat_limit, cat_sitting_weeks FROM party
				WHERE link_code = :code
				""" + lock)
			.param("code", code)
			.query(Party.class)
			.optional();
	}

	private void check(Party party, RsvpInput input) {
		require(!input.guests().isEmpty(), "Please add at least one name.");
		require(input.guests().size() <= party.seatLimit(),
				"Your invitation has room for " + party.seatLimit() + ". Please remove someone.");

		Set<String> eventIds = wedding.events().stream().map(Event::id).collect(Collectors.toSet());
		Set<String> attended = new HashSet<>();
		for (GuestInput guest : input.guests()) {
			require(!guest.name().isBlank(), "Please enter a name for each person.");
			require(guest.name().length() <= MAX_NAME_LENGTH, "Please shorten the name to 100 characters.");
			require(guest.allergyNotes() == null || guest.allergyNotes().length() <= MAX_ALLERGY_LENGTH,
					"Please shorten the allergy note to 500 characters.");
			attended.addAll(guest.eventIds());
		}
		require(eventIds.containsAll(attended), "That event doesn't exist.");

		String hotel = input.hotelId();
		require(hotel == null || wedding.hotels().stream().anyMatch(h -> h.id().equals(hotel)),
				"Please choose a hotel from the list.");
		require(input.shuttleEventIds().isEmpty() || hotel != null,
				"The shuttle is only for guests at the suggested hotels.");
		require(attended.containsAll(input.shuttleEventIds()),
				"You can only request a shuttle for an event someone is attending.");
	}

	private void saveEvents(Party party, RsvpInput input) {
		// This also clears the party's attendance, which saveGuests adds back.
		db.sql("DELETE FROM rsvp_event WHERE party_id = ?").param(party.id()).update();
		for (Event event : wedding.events()) {
			db.sql("INSERT INTO rsvp_event (party_id, event_id, needs_shuttle) VALUES (?, ?, ?)")
				.param(party.id())
				.param(event.id())
				.param(input.shuttleEventIds().contains(event.id()))
				.update();
		}
	}

	/** Keeps the same row for a guest who is edited, so a table placement can point to it later. */
	private void saveGuests(Party party, List<GuestInput> guests) {
		Map<String, Integer> seatsByGuestId = db.sql("SELECT id, seat_number FROM guest WHERE party_id = ?")
			.param(party.id())
			.query((row, n) -> Map.entry(row.getString("id"), row.getInt("seat_number")))
			.list()
			.stream()
			.collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));

		List<String> keptIds = guests.stream().map(GuestInput::id).filter(id -> id != null).toList();
		require(seatsByGuestId.keySet().containsAll(keptIds) && Set.copyOf(keptIds).size() == keptIds.size(),
				"Your reply has changed since you opened it. Please refresh the page.");

		for (String id : seatsByGuestId.keySet()) {
			if (!keptIds.contains(id)) {
				db.sql("DELETE FROM guest WHERE id = ?").param(Long.valueOf(id)).update();
			}
		}

		Set<Integer> takenSeats = keptIds.stream().map(seatsByGuestId::get).collect(Collectors.toSet());
		int nextSeat = 1;
		for (GuestInput guest : guests) {
			long guestId;
			if (guest.id() != null) {
				guestId = Long.parseLong(guest.id());
				updateGuest(guestId, guest);
			}
			else {
				while (!takenSeats.add(nextSeat)) {
					nextSeat++;
				}
				guestId = insertGuest(party, nextSeat, guest);
			}
			for (String eventId : new HashSet<>(guest.eventIds())) {
				db.sql("INSERT INTO attendance (guest_id, party_id, event_id) VALUES (?, ?, ?)")
					.param(guestId)
					.param(party.id())
					.param(eventId)
					.update();
			}
		}
	}

	private void updateGuest(long id, GuestInput guest) {
		db.sql("""
				UPDATE guest SET name = :name, is_child = :child, vegan = :vegan,
				    gluten_free = :glutenFree, allergy_notes = :allergyNotes
				WHERE id = :id
				""").param("id", id).params(details(guest)).update();
	}

	private long insertGuest(Party party, int seat, GuestInput guest) {
		return db.sql("""
				INSERT INTO guest (party_id, seat_limit, seat_number, name, is_child, vegan, gluten_free, allergy_notes)
				VALUES (:party, :seats, :seat, :name, :child, :vegan, :glutenFree, :allergyNotes)
				RETURNING id
				""")
			.param("party", party.id())
			.param("seats", party.seatLimit())
			.param("seat", seat)
			.params(details(guest))
			.query(Long.class)
			.single();
	}

	private static Map<String, Object> details(GuestInput guest) {
		String allergies = guest.allergyNotes() == null ? "" : guest.allergyNotes().strip();
		Map<String, Object> details = new HashMap<>();
		details.put("name", guest.name().strip());
		details.put("child", guest.child());
		details.put("vegan", guest.vegan());
		details.put("glutenFree", guest.glutenFree());
		details.put("allergyNotes", allergies.isEmpty() ? null : allergies);
		return details;
	}

	private Invitation toInvitation(Party party) {
		return toInvitation(party, findReplies(List.of(party.id())).get(party.id()));
	}

	private Invitation toInvitation(Party party, Reply reply) {
		return new Invitation(party.name(), party.inviteeName(), party.seatLimit(), wedding.rsvpDeadline(),
				wedding.isRsvpOpen(), wedding.hotels(), reply, party.catSittingWeeks(), wedding.zelle());
	}

	/** Loads any number of replies with the same four queries. Parties without a reply are left out. */
	private Map<Long, Reply> findReplies(List<Long> partyIds) {
		if (partyIds.isEmpty()) {
			return Map.of();
		}
		Map<Long, List<String>> shuttles = db
			.sql("SELECT party_id, event_id FROM rsvp_event WHERE party_id IN (:ids) AND needs_shuttle ORDER BY event_id")
			.param("ids", partyIds)
			.query((row, n) -> Map.entry(row.getLong("party_id"), row.getString("event_id")))
			.list()
			.stream()
			.collect(groupByKey());
		Map<Long, List<String>> eventsByGuest = db
			.sql("SELECT guest_id, event_id FROM attendance WHERE party_id IN (:ids) ORDER BY event_id")
			.param("ids", partyIds)
			.query((row, n) -> Map.entry(row.getLong("guest_id"), row.getString("event_id")))
			.list()
			.stream()
			.collect(groupByKey());
		Map<Long, List<Guest>> guests = db
			.sql("SELECT * FROM guest WHERE party_id IN (:ids) ORDER BY party_id, seat_number")
			.param("ids", partyIds)
			.query((row, n) -> Map.entry(row.getLong("party_id"),
					new Guest(row.getLong("id"), row.getString("name"), row.getBoolean("is_child"),
							row.getBoolean("vegan"), row.getBoolean("gluten_free"), row.getString("allergy_notes"),
							eventsByGuest.getOrDefault(row.getLong("id"), List.of()))))
			.list()
			.stream()
			.collect(groupByKey());

		Map<Long, Reply> replies = new HashMap<>();
		db.sql("SELECT party_id, hotel FROM rsvp WHERE party_id IN (:ids)").param("ids", partyIds).query(row -> {
			long id = row.getLong("party_id");
			replies.put(id, new Reply(row.getString("hotel"), guests.getOrDefault(id, List.of()),
					shuttles.getOrDefault(id, List.of())));
		});
		return replies;
	}

	private static <T> Collector<Map.Entry<Long, T>, ?, Map<Long, List<T>>> groupByKey() {
		return Collectors.groupingBy(Map.Entry::getKey, Collectors.mapping(Map.Entry::getValue, Collectors.toList()));
	}

}
