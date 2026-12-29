-- The person the invitation was issued to. The RSVP form fills them in as the first guest.
ALTER TABLE party ADD COLUMN invitee_name text;

-- Parties added before this existed use their party name until an admin corrects it.
UPDATE party SET invitee_name = name;

ALTER TABLE party
    ALTER COLUMN invitee_name SET NOT NULL,
    ADD CONSTRAINT party_invitee_name_check CHECK (trim(invitee_name) <> '');
