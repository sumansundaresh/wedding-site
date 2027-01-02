package com.wedding.rsvp;

import com.netflix.graphql.dgs.DgsComponent;
import com.netflix.graphql.dgs.DgsMutation;
import com.netflix.graphql.dgs.DgsQuery;
import com.netflix.graphql.dgs.InputArgument;

/** Connects the invitation query and submitRsvp mutation to RsvpService. */
@DgsComponent
public class RsvpDataFetcher {

	private final RsvpService rsvps;

	public RsvpDataFetcher(RsvpService rsvps) {
		this.rsvps = rsvps;
	}

	@DgsQuery
	public Invitation invitation(@InputArgument String code) {
		return rsvps.findInvitation(code).orElse(null);
	}

	@DgsMutation
	public Invitation submitRsvp(@InputArgument String code, @InputArgument RsvpInput input) {
		return rsvps.submit(code, input);
	}

	@DgsMutation
	public Invitation offerCatSitting(@InputArgument String code, @InputArgument Integer weeks) {
		return rsvps.offerCatSitting(code, weeks);
	}

}
