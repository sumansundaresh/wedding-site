package com.wedding.admin;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import com.jayway.jsonpath.JsonPath;
import com.wedding.TestDatabase;
import graphql.schema.GraphQLFieldDefinition;
import graphql.schema.GraphQLSchema;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.graphql.execution.GraphQlSource;

/** Sends real web requests, to check that the admin parts are locked. */
@Import(TestDatabase.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AdminLoginTest {

	private static final String RSVP = "input: { guests: [], shuttleEventIds: [] }";

	private static final String PARTY = "input: { name: \\\"A\\\", inviteeName: \\\"A\\\", seatLimit: 1 }";

	/** Every admin operation. A new one must be added here, or the last test fails. */
	private static final Map<String, String> ADMIN_OPERATIONS = Map.of(
			"parties", "{ parties { id } }",
			"addParty", "mutation { addParty(" + PARTY + ") { id } }",
			"importParties", "mutation { importParties(" + PARTY + ") }",
			"updateParty", "mutation { updateParty(id: 1, " + PARTY + ") { id } }",
			"deleteParty", "mutation { deleteParty(id: 1) }",
			"replaceLink", "mutation { replaceLink(partyId: 1) { linkCode } }",
			"setLinkShared", "mutation { setLinkShared(partyId: 1, linkCode: \\\"A\\\", shared: true) { id } }",
			"submitRsvpForParty", "mutation { submitRsvpForParty(partyId: 1, " + RSVP + ") { id } }");

	private static final List<String> PUBLIC_OPERATIONS = List.of("events", "rsvpDeadline", "venmo", "invitation",
			"submitRsvp", "offerCatSitting");

	@LocalServerPort
	int port;

	@Autowired
	GraphQlSource source;

	private final HttpClient http = HttpClient.newHttpClient();

	@Test
	void everyAdminOperationIsRefusedWithoutLoggingIn() throws Exception {
		for (var operation : ADMIN_OPERATIONS.entrySet()) {
			String response = graphql(operation.getValue(), "").body();
			assertThat(JsonPath.<String>read(response, "$.errors[0].extensions.errorType")).as(operation.getKey())
				.isEqualTo("PERMISSION_DENIED");
		}
	}

	@Test
	void theRightPasswordUnlocksAndLoggingOutLocksAgain() throws Exception {
		HttpResponse<String> login = post("/auth/login", "application/x-www-form-urlencoded",
				"username=admin&password=test-admin-password", "");
		String setCookie = login.headers().firstValue("Set-Cookie").orElseThrow();
		String cookie = setCookie.split(";")[0];

		assertThat(login.statusCode()).isEqualTo(204);
		assertThat(setCookie).contains("HttpOnly", "Secure", "SameSite=Strict");
		assertThat(graphql("{ parties { id } }", cookie).body()).doesNotContain("errors");

		post("/auth/logout", "application/x-www-form-urlencoded", "", cookie);
		assertThat(graphql("{ parties { id } }", cookie).body()).contains("PERMISSION_DENIED");
	}

	@Test
	void theWrongPasswordIsRefused() throws Exception {
		assertThat(post("/auth/login", "application/x-www-form-urlencoded", "username=admin&password=wrong", "")
			.statusCode()).isEqualTo(401);
	}

	@Test
	void guestsStillDoNotNeedToLogIn() throws Exception {
		assertThat(graphql("{ events { name } }", "").body()).contains("Main ceremony");
	}

	@Test
	void everyOperationIsKnownToBePublicOrAdmin() {
		GraphQLSchema schema = source.schema();
		List<String> operations = Stream.of(schema.getQueryType(), schema.getMutationType())
			.flatMap(type -> type.getFieldDefinitions().stream())
			.map(GraphQLFieldDefinition::getName)
			.filter(name -> !name.startsWith("_"))
			.toList();

		assertThat(operations).containsExactlyInAnyOrderElementsOf(
				Stream.concat(PUBLIC_OPERATIONS.stream(), ADMIN_OPERATIONS.keySet().stream()).toList());
	}

	private HttpResponse<String> graphql(String query, String cookie) throws IOException, InterruptedException {
		return post("/graphql", "application/json", "{\"query\": \"" + query + "\"}", cookie);
	}

	private HttpResponse<String> post(String path, String type, String body, String cookie)
			throws IOException, InterruptedException {
		var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
			.header("Content-Type", type)
			.header("Cookie", cookie)
			.POST(HttpRequest.BodyPublishers.ofString(body))
			.build();
		return http.send(request, HttpResponse.BodyHandlers.ofString());
	}

}
