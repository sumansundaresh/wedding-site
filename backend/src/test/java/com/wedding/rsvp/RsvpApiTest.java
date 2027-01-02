package com.wedding.rsvp;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.DocumentContext;
import com.jayway.jsonpath.JsonPath;
import com.netflix.graphql.dgs.DgsQueryExecutor;
import com.wedding.TestDatabase;
import graphql.ExecutionResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

/** Uses the API the way the RSVP page does. Each test's changes are undone afterwards. */
@Import(TestDatabase.class)
@SpringBootTest(properties = { "wedding.rsvp-deadline=2999-01-01", "wedding.venmo= ", "wedding.zelle=test@example.com" })
@Transactional
class RsvpApiTest {

	private static final String INVITATION = """
			{ partyName inviteeName seatLimit canReply catSittingWeeks zelle reply {
			    hotelId shuttleEventIds guests { id name child vegan glutenFree allergyNotes eventIds } } }
			""";

	@Autowired
	DgsQueryExecutor api;

	@Autowired
	JdbcClient db;

	@BeforeEach
	void addTwoParties() {
		addParty("Patel family", "Asha Patel", 3, "PATEL-LINK");
		addParty("Lee family", "Jin Lee", 2, "LEE-LINK");
	}

	@Test
	void eachLinkOpensOnlyItsOwnInvitation() {
		assertThat(open("PATEL-LINK").<String>read("$.partyName")).isEqualTo("Patel family");
		assertThat(open("LEE-LINK").<String>read("$.partyName")).isEqualTo("Lee family");
	}

	@Test
	void saysWhoTheInvitationWasIssuedTo() {
		assertThat(open("PATEL-LINK").<String>read("$.inviteeName")).isEqualTo("Asha Patel");
	}

	@Test
	void aWrongOrEmptyCodeOpensNothing() {
		assertThat(run("query($code: String!) { invitation(code: $code) { partyName } }", Map.of("code", "nope"))
			.<Map<String, Object>>getData()).containsEntry("invitation", null);
		assertThat(run("query($code: String!) { invitation(code: $code) { partyName } }", Map.of("code", ""))
			.<Map<String, Object>>getData()).containsEntry("invitation", null);
		assertThat(error("nope", null, List.of(guest(null, "Asha")), List.of())).contains("wasn't found");
	}

	@Test
	void savesEveryDetailOfAReply() {
		Map<String, Object> mia = guest(null, " Mia ", "ceremony");
		mia.putAll(Map.of("child", true, "vegan", true, "glutenFree", true, "allergyNotes", "Peanuts"));

		submit("PATEL-LINK", "san-ramon-marriott", List.of(guest(null, "Asha", "ceremony", "welcome-dinner"), mia),
				List.of("ceremony"));

		var reply = open("PATEL-LINK");
		assertThat(reply.<List<String>>read("$.reply.guests[*].name")).containsExactly("Asha", "Mia");
		assertThat(reply.<List<String>>read("$.reply.guests[0].eventIds")).containsExactly("ceremony",
				"welcome-dinner");
		assertThat(reply.<Map<String, Object>>read("$.reply.guests[1]")).containsEntry("child", true)
			.containsEntry("vegan", true)
			.containsEntry("glutenFree", true)
			.containsEntry("allergyNotes", "Peanuts");
		assertThat(reply.<String>read("$.reply.hotelId")).isEqualTo("san-ramon-marriott");
		assertThat(reply.<List<String>>read("$.reply.shuttleEventIds")).containsExactly("ceremony");
	}

	@Test
	void editingKeepsTheSameGuestAndReusesFreedSeats() {
		submit("PATEL-LINK", null, List.of(guest(null, "Asha"), guest(null, "Ravi"), guest(null, "Mia")), List.of());
		List<String> ids = open("PATEL-LINK").read("$.reply.guests[*].id");

		submit("PATEL-LINK", null,
				List.of(guest(ids.get(1), "Ravi P", "ceremony"), guest(ids.get(2), "Mia"), guest(null, "Dev")),
				List.of());

		var reply = open("PATEL-LINK");
		assertThat(reply.<List<String>>read("$.reply.guests[*].name")).containsExactlyInAnyOrder("Ravi P", "Mia",
				"Dev");
		assertThat(reply.<List<String>>read("$.reply.guests[?(@.name == 'Ravi P')].id")).containsExactly(ids.get(1));
	}

	@Test
	void aPartyCannotSeeOrChangeAnotherPartysGuests() {
		submit("PATEL-LINK", null, List.of(guest(null, "Asha", "ceremony")), List.of());
		List<String> patelIds = open("PATEL-LINK").read("$.reply.guests[*].id");

		assertThat(open("LEE-LINK").<Object>read("$.reply")).isNull();
		assertThat(error("LEE-LINK", null, List.of(guest(patelIds.getFirst(), "Changed")), List.of()))
			.contains("refresh");
		assertThat(db.sql("SELECT name FROM guest WHERE id = ?")
			.param(Long.valueOf(patelIds.getFirst()))
			.query(String.class)
			.single()).isEqualTo("Asha");
	}

	@Test
	void rejectsRepliesThatBreakTheRules() {
		assertThat(error("LEE-LINK", null, List.of(guest(null, "A"), guest(null, "B"), guest(null, "C")), List.of()))
			.contains("room for 2");
		assertThat(error("LEE-LINK", null, List.of(), List.of())).contains("at least one name");
		assertThat(error("LEE-LINK", null, List.of(guest(null, " ")), List.of())).contains("name for each person");
		assertThat(error("LEE-LINK", null, List.of(guest(null, "A", "after-party")), List.of()))
			.contains("event doesn't exist");
		assertThat(error("LEE-LINK", "other-hotel", List.of(guest(null, "A")), List.of())).contains("from the list");
		assertThat(error("LEE-LINK", null, List.of(guest(null, "A", "ceremony")), List.of("ceremony")))
			.contains("suggested hotels");
		assertThat(error("LEE-LINK", "san-ramon-marriott", List.of(guest(null, "A")), List.of("ceremony")))
			.contains("someone is attending");
	}

	@Test
	void aPartyCanOfferChangeAndWithdrawCatSitting() {
		assertThat(open("PATEL-LINK").<Integer>read("$.catSittingWeeks")).isNull();

		for (Integer weeks : Arrays.asList(1, 2, null)) {
			assertThat(offer("PATEL-LINK", weeks).getErrors()).isEmpty();
			assertThat(open("PATEL-LINK").<Integer>read("$.catSittingWeeks")).isEqualTo(weeks);
			assertThat(open("LEE-LINK").<Integer>read("$.catSittingWeeks")).isNull();
		}
	}

	@Test
	void refusesCatSittingOffersThatBreakTheRules() {
		assertThat(offer("PATEL-LINK", 3).getErrors().getFirst().getMessage()).contains("1 or 2 weeks");
		assertThat(offer("nope", 1).getErrors().getFirst().getMessage()).contains("wasn't found");
	}

	@Test
	void showsZelleOnlyWithAnInvitationAndHidesEmptyPaymentDetails() {
		assertThat(open("PATEL-LINK").<String>read("$.zelle")).isEqualTo("test@example.com");
		assertThat(run("{ zelle }", Map.of()).getErrors()).isNotEmpty();
		assertThat(run("{ venmo }", Map.of()).<Map<String, Object>>getData()).containsEntry("venmo", null);
	}

	private ExecutionResult offer(String code, Integer weeks) {
		Map<String, Object> variables = new HashMap<>(Map.of("code", code));
		variables.put("weeks", weeks);
		return run("mutation($code: String!, $weeks: Int) { offerCatSitting(code: $code, weeks: $weeks) { partyName } }",
				variables);
	}

	private void addParty(String name, String invitee, int seats, String link) {
		db.sql("INSERT INTO party (name, invitee_name, seat_limit, link_code) VALUES (?, ?, ?, ?)")
			.param(name)
			.param(invitee)
			.param(seats)
			.param(link)
			.update();
	}

	private static Map<String, Object> guest(String id, String name, String... eventIds) {
		Map<String, Object> guest = new HashMap<>(
				Map.of("name", name, "child", false, "vegan", false, "glutenFree", false, "eventIds",
						Arrays.asList(eventIds)));
		guest.put("id", id);
		return guest;
	}

	private DocumentContext open(String code) {
		ExecutionResult result = run("query($code: String!) { invitation(code: $code) " + INVITATION + " }",
				Map.of("code", code));
		assertThat(result.getErrors()).isEmpty();
		return JsonPath.parse(result.<Map<String, Object>>getData().get("invitation"));
	}

	private ExecutionResult send(String code, String hotelId, List<Map<String, Object>> guests,
			List<String> shuttles) {
		Map<String, Object> input = new HashMap<>(Map.of("guests", guests, "shuttleEventIds", shuttles));
		input.put("hotelId", hotelId);
		return run("mutation($code: String!, $input: RsvpInput!) { submitRsvp(code: $code, input: $input) "
				+ INVITATION + " }", Map.of("code", code, "input", input));
	}

	private void submit(String code, String hotelId, List<Map<String, Object>> guests, List<String> shuttles) {
		assertThat(send(code, hotelId, guests, shuttles).getErrors()).isEmpty();
	}

	private String error(String code, String hotelId, List<Map<String, Object>> guests, List<String> shuttles) {
		return send(code, hotelId, guests, shuttles).getErrors().getFirst().getMessage();
	}

	private ExecutionResult run(String query, Map<String, Object> variables) {
		return api.execute(query, variables);
	}

}
