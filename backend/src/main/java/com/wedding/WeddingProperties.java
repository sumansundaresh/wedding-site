package com.wedding;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import com.wedding.events.Event;
import com.wedding.rsvp.Hotel;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Reads the "wedding" section of application.yml. */
@ConfigurationProperties("wedding")
public record WeddingProperties(List<Event> events, List<Hotel> hotels, LocalDate rsvpDeadline, ZoneId timeZone,
		String venmo, String zelle) {

	public WeddingProperties {
		// An empty setting means the same as a missing one.
		venmo = blankToNull(venmo);
		zelle = blankToNull(zelle);
	}

	/** Guests can reply until the end of the deadline day. */
	public boolean isRsvpOpen() {
		return !LocalDate.now(timeZone).isAfter(rsvpDeadline);
	}

	private static String blankToNull(String text) {
		return text == null || text.isBlank() ? null : text.strip();
	}

}
