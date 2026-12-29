package com.wedding;

import com.netflix.graphql.dgs.exceptions.DgsBadRequestException;

public final class Rules {

	private Rules() {
	}

	/** Stops the request and shows the message to the person using the site. */
	public static void require(boolean condition, String message) {
		if (!condition) {
			throw new DgsBadRequestException(message);
		}
	}

}
