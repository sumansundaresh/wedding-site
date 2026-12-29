package com.wedding.admin;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

/** Stops someone guessing the admin password by trying lots of them. */
class LoginLimit extends OncePerRequestFilter {

	static final int MAX_ATTEMPTS = 10;

	static final Duration WINDOW = Duration.ofMinutes(15);

	private static final RequestMatcher LOGIN = PathPatternRequestMatcher.withDefaults()
		.matcher(HttpMethod.POST, "/auth/login");

	private final Clock clock;

	private final Map<String, Integer> attempts = new HashMap<>();

	private Instant windowEnd = Instant.MIN;

	LoginLimit(Clock clock) {
		this.clock = clock;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		if (LOGIN.matches(request) && !allow(visitor(request))) {
			response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
			return;
		}
		chain.doFilter(request, response);
	}

	/** Counts an attempt. Every count starts again when the 15 minutes are up. */
	synchronized boolean allow(String visitor) {
		Instant now = clock.instant();
		if (!now.isBefore(windowEnd)) {
			attempts.clear();
			windowEnd = now.plus(WINDOW);
		}
		return attempts.merge(visitor, 1, Integer::sum) <= MAX_ATTEMPTS;
	}

	/** After the right password, earlier typing mistakes no longer count. */
	synchronized void succeeded(HttpServletRequest request) {
		attempts.remove(visitor(request));
	}

	/** On DigitalOcean every request arrives through its servers, which put the visitor's address in this header. */
	private static String visitor(HttpServletRequest request) {
		String address = request.getHeader("do-connecting-ip");
		return address != null ? address : request.getRemoteAddr();
	}

}
