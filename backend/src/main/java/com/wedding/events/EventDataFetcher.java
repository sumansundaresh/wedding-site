package com.wedding.events;

import java.time.LocalDate;
import java.util.List;

import com.netflix.graphql.dgs.DgsComponent;
import com.netflix.graphql.dgs.DgsQuery;
import com.wedding.WeddingProperties;

/** Answers the public queries in schema.graphqls. Each method name matches its query name. */
@DgsComponent
public class EventDataFetcher {

	private final WeddingProperties wedding;

	public EventDataFetcher(WeddingProperties wedding) {
		this.wedding = wedding;
	}

	@DgsQuery
	public List<Event> events() {
		return wedding.events();
	}

	@DgsQuery
	public LocalDate rsvpDeadline() {
		return wedding.rsvpDeadline();
	}

	@DgsQuery
	public String venmo() {
		return wedding.venmo();
	}

}
