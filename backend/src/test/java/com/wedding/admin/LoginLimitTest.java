package com.wedding.admin;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.InstantSource;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class LoginLimitTest {

	private final AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2027-01-01T00:00:00Z"));

	private final LoginLimit limit = new LoginLimit(((InstantSource) now::get).withZone(ZoneOffset.UTC));

	@Test
	void blocksOneVisitorAfterTooManyAttemptsButNotOthers() throws Exception {
		for (int i = 0; i < LoginLimit.MAX_ATTEMPTS; i++) {
			assertThat(logIn("1.1.1.1")).isEqualTo(200);
		}

		assertThat(logIn("1.1.1.1")).isEqualTo(429);
		assertThat(logIn("2.2.2.2")).isEqualTo(200);
	}

	@Test
	void allowsAnotherTryLater() throws Exception {
		for (int i = 0; i <= LoginLimit.MAX_ATTEMPTS; i++) {
			logIn("1.1.1.1");
		}

		now.updateAndGet(time -> time.plus(LoginLimit.WINDOW));

		assertThat(logIn("1.1.1.1")).isEqualTo(200);
	}

	@Test
	void forgetsMistakesAfterTheRightPassword() throws Exception {
		for (int i = 0; i < LoginLimit.MAX_ATTEMPTS; i++) {
			logIn("1.1.1.1");
		}

		limit.succeeded(request("/auth/login", "1.1.1.1"));

		assertThat(logIn("1.1.1.1")).isEqualTo(200);
	}

	@Test
	void neverLimitsGuests() throws Exception {
		for (int i = 0; i < 50; i++) {
			assertThat(send(request("/graphql", "1.1.1.1"))).isEqualTo(200);
		}
	}

	private int logIn(String address) throws Exception {
		return send(request("/auth/login", address));
	}

	private int send(MockHttpServletRequest request) throws Exception {
		var response = new MockHttpServletResponse();
		limit.doFilter(request, response, new MockFilterChain());
		return response.getStatus();
	}

	private static MockHttpServletRequest request(String path, String address) {
		var request = new MockHttpServletRequest("POST", path);
		request.addHeader("do-connecting-ip", address);
		return request;
	}

}
