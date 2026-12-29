-- A private note about a party. Only the admin tool shows it, never the RSVP page.
ALTER TABLE party ADD COLUMN admin_note text;
