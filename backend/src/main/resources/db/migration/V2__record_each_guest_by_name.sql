-- Replies now record each person by name, so guests can be seated at tables later.
-- Headcounts and meal totals come from counting these rows, so they always agree.
-- The old reply tables were still empty when this was written, so they are replaced.
DROP TABLE rsvp_event;
DROP TABLE rsvp;

-- One reply per party. If a party has no row here, it hasn't replied.
-- seat_limit is a copy of the party's limit, so the database can check it in "guest".
-- The foreign keys keep the copies correct, even when an admin changes the limit.
CREATE TABLE rsvp (
    party_id   bigint PRIMARY KEY,
    seat_limit integer NOT NULL,
    hotel      text CHECK (trim(hotel) <> ''),  -- empty if not at a suggested hotel
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (party_id, seat_limit),
    FOREIGN KEY (party_id, seat_limit) REFERENCES party (id, seat_limit)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- One row per person. Each takes a numbered seat: 1, 2, 3 and so on, up to the limit.
CREATE TABLE guest (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    party_id      bigint NOT NULL,
    seat_limit    integer NOT NULL,
    seat_number   integer NOT NULL,

    name          text NOT NULL CHECK (trim(name) <> ''),
    is_child      boolean NOT NULL DEFAULT false,
    vegan         boolean NOT NULL DEFAULT false,
    gluten_free   boolean NOT NULL DEFAULT false,
    allergy_notes text,

    UNIQUE (id, party_id),
    CONSTRAINT one_guest_per_seat UNIQUE (party_id, seat_number),
    CONSTRAINT guest_within_seat_limit CHECK (seat_number BETWEEN 1 AND seat_limit),
    FOREIGN KEY (party_id, seat_limit) REFERENCES rsvp (party_id, seat_limit)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- One row per party for each event: whether the party needs the shuttle.
CREATE TABLE rsvp_event (
    party_id      bigint NOT NULL REFERENCES rsvp ON DELETE CASCADE,
    event_id      text NOT NULL CHECK (event_id IN ('welcome-dinner', 'ceremony')),
    needs_shuttle boolean NOT NULL DEFAULT false,

    PRIMARY KEY (party_id, event_id)
);

-- One row for each person attending each event. No row means not attending.
CREATE TABLE attendance (
    guest_id bigint NOT NULL,
    party_id bigint NOT NULL,
    event_id text NOT NULL,

    PRIMARY KEY (guest_id, event_id),
    FOREIGN KEY (guest_id, party_id) REFERENCES guest (id, party_id) ON DELETE CASCADE,
    FOREIGN KEY (party_id, event_id) REFERENCES rsvp_event ON DELETE CASCADE
);
