package com.wedding.rsvp;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;
import java.util.stream.Collectors;

/** Makes link codes and passwords, and scrambles them so the real ones are never stored. */
public final class AccessCodes {

	// Leaves out 0, 1, I, L and O, which are easy to mix up.
	private static final String LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

	private static final SecureRandom RANDOM = new SecureRandom();

	private AccessCodes() {
	}

	/** A code for a private link. Nobody types it, so it is long. */
	public static String newLinkCode() {
		return random(26);
	}

	/** A password that can be typed, like "KMPT-7X4R-WQ9B". */
	public static String newPassword() {
		return random(4) + "-" + random(4) + "-" + random(4);
	}

	private static String random(int length) {
		return RANDOM.ints(length, 0, LETTERS.length())
			.mapToObj(i -> String.valueOf(LETTERS.charAt(i)))
			.collect(Collectors.joining());
	}

	/**
	 * Ignores case, spaces and dashes, so guests don't have to type a password perfectly. This fast
	 * hash is only safe for long random codes that we generate, never for passwords people choose.
	 */
	public static String hash(String code) {
		String normalized = code.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256").digest(normalized.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		}
		catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}

}
