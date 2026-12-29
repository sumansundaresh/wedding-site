package com.wedding.admin;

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
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.transaction.TestTransaction;
import org.springframework.transaction.annotation.Transactional;

/** What an admin can do. The deadline has passed here, because admins can still change replies. */
@Import(TestDatabase.class)
@SpringBootTest(properties = "wedding.rsvp-deadline=2020-01-01")
@Transactional
@WithMockUser(roles = "ADMIN")
class AdminApiTest {

	private static final String PARTY = """
			{ id name inviteeName email seatLimit hasAccess note
			  invitation { reply { hotelId shuttleEventIds guests { id name eventIds } } } }
			""";

	@Autowired
	DgsQueryExecutor api;

	@Test
	void addsAndEditsAParty() {
		String id = addParty(4);
		var added = parties();
		assertThat(added.<String>read("$[0].name")).isEqualTo("Patel family");
		assertThat(added.<String>read("$[0].email")).isEqualTo("asha@example.com");
		assertThat(added.<Boolean>read("$[0].hasAccess")).isFalse();
		assertThat(added.<Object>read("$[0].invitation.reply")).isNull();

		succeed(update(id, party("The Patels", "Asha Patel", " ", 5)));

		var edited = parties();
		assertThat(edited.<String>read("$[0].name")).isEqualTo("The Patels");
		assertThat(edited.<Object>read("$[0].email")).isNull();
		assertThat(edited.<Integer>read("$[0].seatLimit")).isEqualTo(5);
	}

	@Test
	void refusesIncompleteParties() {
		assertThat(message(add(party(" ", "Asha", null, 2)))).contains("party name");
		assertThat(message(add(party("Patel", " ", null, 2)))).contains("issued to");
		assertThat(message(add(party("Patel", "Asha", "not-an-email", 2)))).contains("email address");
		assertThat(message(add(party("Patel", "Asha", null, 0)))).contains("between 1 and 50");
	}

	@Test
	void importsManyPartiesWithPrivateNotes() {
		Map<String, Object> first = party("Asha & Ravi", "Asha", null, 2);
		first.put("note", "Sheet: Asha (climbing)+Ravi");

		var result = importAll(first, party("Jin", "Jin", null, 1));

		succeed(result);
		assertThat(result.<Map<String, Object>>getData()).containsEntry("importParties", 2);
		assertThat(parties().<List<String>>read("$[*].name")).containsExactly("Asha & Ravi", "Jin");
		assertThat(parties().<String>read("$[0].note")).isEqualTo("Sheet: Asha (climbing)+Ravi");
		assertThat(parties().<List<Boolean>>read("$[*].hasAccess")).containsExactly(false, false);
	}

	@Test
	void importsNothingIfOnePartyHasAProblem() {
		// Runs outside this test's transaction, so that the import's own undo is what gets tested.
		TestTransaction.end();

		assertThat(message(importAll(party("Good", "Good", null, 2), party("Bad", "Bad", null, 0))))
			.isEqualTo("Bad: Seats must be between 1 and 50.");
		assertThat(parties().<List<Object>>read("$")).isEmpty();
	}

	@Test
	void newAccessOpensTheInvitationAndReplacesTheOldAccess() {
		String id = addParty(4);
		var first = createAccess(id);
		assertThat(opens(first.read("$.linkCode"))).isTrue();
		assertThat(opens(first.read("$.password"))).isTrue();

		var second = createAccess(id);

		assertThat(opens(first.read("$.linkCode"))).isFalse();
		assertThat(opens(first.read("$.password"))).isFalse();
		assertThat(opens(second.read("$.password"))).isTrue();
		assertThat(second.<String>read("$.password")).matches("[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}");
	}

	@Test
	void savesAReplyForAPartyAfterTheDeadline() {
		String id = addParty(2);

		succeed(reply(id, guest("Asha", "ceremony"), guest("Ravi")));

		assertThat(parties().<List<String>>read("$[0].invitation.reply.guests[*].name")).containsExactly("Asha",
				"Ravi");
		assertThat(message(reply(id, guest("A"), guest("B"), guest("C")))).contains("room for 2");
	}

	@Test
	void seatsCanBeLoweredToThePeopleNamedButNoFurther() {
		String id = addParty(4);
		succeed(reply(id, guest("Asha"), guest("Ravi"), guest("Mia")));
		List<Map<String, Object>> guests = parties().read("$[0].invitation.reply.guests");
		Map<String, Object> mia = guest("Mia");
		mia.put("id", guests.get(2).get("id"));
		succeed(reply(id, mia)); // Only Mia, who is still in seat 3.

		succeed(update(id, party("Patel family", "Asha", null, 1)));
		succeed(update(id, party("Patel family", "Asha", null, 2)));
		succeed(reply(id, guest("Asha"), guest("Ravi")));

		assertThat(message(update(id, party("Patel family", "Asha", null, 1)))).contains("already names 2 people");
	}

	@Test
	void keepsEachPartysReplySeparate() {
		String first = addParty(2);
		addParty(2);
		succeed(reply(first, guest("Asha", "ceremony")));

		List<Object> replies = parties().read("$[*].invitation.reply");
		assertThat(replies).hasSize(2).containsOnlyOnce((Object) null);
	}

	@Test
	void deletesAPartyAndItsReply() {
		String id = addParty(2);
		succeed(reply(id, guest("Asha", "ceremony")));

		succeed(run("mutation($id: ID!) { deleteParty(id: $id) }", Map.of("id", id)));

		assertThat(parties().<List<Object>>read("$")).isEmpty();
	}

	private static Map<String, Object> party(String name, String invitee, String email, int seats) {
		Map<String, Object> input = new HashMap<>(Map.of("name", name, "inviteeName", invitee, "seatLimit", seats));
		input.put("email", email);
		return input;
	}

	private static Map<String, Object> guest(String name, String... eventIds) {
		return new HashMap<>(Map.of("name", name, "child", false, "vegan", false, "glutenFree", false, "eventIds",
				Arrays.asList(eventIds)));
	}

	private String addParty(int seats) {
		var result = add(party("Patel family", "Asha", "asha@example.com", seats));
		succeed(result);
		return JsonPath.parse(result.<Map<String, Object>>getData()).read("$.addParty.id");
	}

	private ExecutionResult add(Map<String, Object> input) {
		return run("mutation($input: PartyInput!) { addParty(input: $input) " + PARTY + " }", Map.of("input", input));
	}

	@SafeVarargs
	private ExecutionResult importAll(Map<String, Object>... inputs) {
		return run("mutation($input: [PartyInput!]!) { importParties(input: $input) }",
				Map.of("input", List.of(inputs)));
	}

	private ExecutionResult update(String id, Map<String, Object> input) {
		return run("mutation($id: ID!, $input: PartyInput!) { updateParty(id: $id, input: $input) " + PARTY + " }",
				Map.of("id", id, "input", input));
	}

	@SafeVarargs
	private ExecutionResult reply(String id, Map<String, Object>... guests) {
		return run("mutation($id: ID!, $input: RsvpInput!) { submitRsvpForParty(partyId: $id, input: $input) " + PARTY
				+ " }", Map.of("id", id, "input", Map.of("guests", List.of(guests), "shuttleEventIds", List.of())));
	}

	private DocumentContext createAccess(String id) {
		var result = run("mutation($id: ID!) { createAccess(partyId: $id) { linkCode password } }", Map.of("id", id));
		succeed(result);
		return JsonPath.parse(result.<Map<String, Object>>getData().get("createAccess"));
	}

	private boolean opens(String code) {
		var result = run("query($code: String!) { invitation(code: $code) { partyName } }", Map.of("code", code));
		return result.<Map<String, Object>>getData().get("invitation") != null;
	}

	private DocumentContext parties() {
		var result = run("{ parties " + PARTY + " }", Map.of());
		succeed(result);
		return JsonPath.parse(result.<Map<String, Object>>getData().get("parties"));
	}

	private static void succeed(ExecutionResult result) {
		assertThat(result.getErrors()).isEmpty();
	}

	private static String message(ExecutionResult result) {
		return result.getErrors().getFirst().getMessage();
	}

	private ExecutionResult run(String query, Map<String, Object> variables) {
		return api.execute(query, variables);
	}

}
