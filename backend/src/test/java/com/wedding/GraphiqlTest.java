package com.wedding;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

/** The deployed app must not offer GraphiQL, the in-browser query page. */
@Import(TestDatabase.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GraphiqlTest {

	@LocalServerPort
	int port;

	@Test
	void graphiqlIsOffOutsideTheLocalProfile() throws Exception {
		var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/graphiql")).GET().build();
		var response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());

		assertThat(response.statusCode()).isNotEqualTo(200);
		assertThat(response.body()).doesNotContainIgnoringCase("graphiql");
	}

}
