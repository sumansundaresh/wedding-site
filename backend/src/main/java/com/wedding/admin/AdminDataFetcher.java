package com.wedding.admin;

import java.util.List;

import com.netflix.graphql.dgs.DgsComponent;
import com.netflix.graphql.dgs.DgsMutation;
import com.netflix.graphql.dgs.DgsQuery;
import com.netflix.graphql.dgs.InputArgument;
import com.wedding.rsvp.RsvpInput;
import com.wedding.rsvp.RsvpService;
import org.springframework.security.access.prepost.PreAuthorize;

/** Everything here needs the admin login, because of the @PreAuthorize line. */
@DgsComponent
@PreAuthorize("hasRole('ADMIN')")
public class AdminDataFetcher {

	private final PartyService parties;

	private final RsvpService rsvps;

	public AdminDataFetcher(PartyService parties, RsvpService rsvps) {
		this.parties = parties;
		this.rsvps = rsvps;
	}

	@DgsQuery
	public List<AdminParty> parties() {
		return parties.findAll();
	}

	@DgsMutation
	public AdminParty addParty(@InputArgument PartyInput input) {
		return parties.find(parties.add(input));
	}

	@DgsMutation
	public int importParties(@InputArgument List<PartyInput> input) {
		return parties.addAll(input);
	}

	@DgsMutation
	public AdminParty updateParty(@InputArgument Long id, @InputArgument PartyInput input) {
		parties.update(id, input);
		return parties.find(id);
	}

	@DgsMutation
	public boolean deleteParty(@InputArgument Long id) {
		return parties.delete(id);
	}

	@DgsMutation
	public AdminParty replaceLink(@InputArgument Long partyId) {
		parties.replaceLink(partyId);
		return parties.find(partyId);
	}

	@DgsMutation
	public AdminParty setLinkShared(@InputArgument Long partyId, @InputArgument String linkCode,
			@InputArgument boolean shared) {
		parties.setLinkShared(partyId, linkCode, shared);
		return parties.find(partyId);
	}

	@DgsMutation
	public AdminParty submitRsvpForParty(@InputArgument Long partyId, @InputArgument RsvpInput input) {
		rsvps.submitForParty(partyId, input);
		return parties.find(partyId);
	}

}
