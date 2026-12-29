package com.wedding.events;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import com.netflix.graphql.dgs.DgsQueryExecutor;
import com.wedding.TestDatabase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@Import(TestDatabase.class)
@SpringBootTest
class EventDataFetcherTest {

	@Autowired
	DgsQueryExecutor queryExecutor;

	@Test
	void returnsBothEventsInOrder() {
		List<String> dates = queryExecutor.executeAndExtractJsonPath("{ events { date } }", "data.events[*].date");

		assertThat(dates).containsExactly("2027-05-22", "2027-05-23");
	}

	@Test
	void leavesOutATimeThatIsNotConfirmed() {
		List<String> times = queryExecutor.executeAndExtractJsonPath("{ events { time } }", "data.events[*].time");

		assertThat(times).containsExactly("4–9pm", null);
	}

	@Test
	void returnsTheDeadline() {
		String deadline = queryExecutor.executeAndExtractJsonPath("{ rsvpDeadline }", "data.rsvpDeadline");

		assertThat(deadline).isEqualTo("2027-04-15");
	}

}
