package com.wedding.rsvp;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import com.wedding.TestDatabase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

@Import(TestDatabase.class)
@SpringBootTest(properties = "wedding.rsvp-deadline=2020-01-01")
@Transactional
class RsvpDeadlineTest {

	@Autowired
	RsvpService rsvps;

	@Autowired
	JdbcClient db;

	@Test
	void afterTheDeadlineAPartyCanLookButNotReply() {
		db.sql("INSERT INTO party (name, invitee_name, seat_limit, link_token_hash) VALUES ('Late family', 'Asha', 2, ?)")
			.param(AccessCodes.hash("LATE"))
			.update();
		var guest = new GuestInput(null, "Asha", false, false, false, null, List.of());

		assertThat(rsvps.findInvitation("LATE").orElseThrow().canReply()).isFalse();
		assertThatThrownBy(() -> rsvps.submit("LATE", new RsvpInput(null, List.of(guest), List.of())))
			.hasMessageContaining("deadline has passed");
	}

}
