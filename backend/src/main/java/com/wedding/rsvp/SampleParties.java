package com.wedding.rsvp;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Adds made-up invitations to try on your own computer. Only runs with "./gradlew bootRun". */
@Component
@Profile("local")
class SampleParties implements ApplicationRunner {

	private final JdbcClient db;

	SampleParties(JdbcClient db) {
		this.db = db;
	}

	@Override
	public void run(ApplicationArguments args) {
		add("The Sample Family", "Asha Sample", 4, "sample-family");
		add("Sam Solo", "Sam Solo", 1, "sample-solo");
	}

	private void add(String name, String invitee, int seats, String password) {
		db.sql("""
				INSERT INTO party (name, invitee_name, seat_limit, link_token_hash, password_hash) VALUES (?, ?, ?, ?, ?)
				ON CONFLICT (password_hash) DO UPDATE SET invitee_name = EXCLUDED.invitee_name
				""")
			.param(name)
			.param(invitee)
			.param(seats)
			.param(AccessCodes.hash(password + "-link"))
			.param(AccessCodes.hash(password))
			.update();
	}

}
