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
		add("The Sample Family", "Asha Sample", 4, "sample-family-link");
		add("Sam Solo", "Sam Solo", 1, "sample-solo-link");
	}

	private void add(String name, String invitee, int seats, String linkCode) {
		// Gives a sample party from an earlier run its usual link back, instead of adding it twice.
		int found = db.sql("UPDATE party SET link_code = ? WHERE id = (SELECT min(id) FROM party WHERE name = ?)")
			.param(linkCode)
			.param(name)
			.update();
		if (found == 0) {
			db.sql("INSERT INTO party (name, invitee_name, seat_limit, link_code) VALUES (?, ?, ?, ?)")
				.param(name)
				.param(invitee)
				.param(seats)
				.param(linkCode)
				.update();
		}
	}

}
