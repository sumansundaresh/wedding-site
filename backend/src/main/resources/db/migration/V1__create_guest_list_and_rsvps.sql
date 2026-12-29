-- Once this has run on the live database, never edit it. Add a V2__... file instead.

-- One row per invitation, filled in by an admin.
CREATE TABLE party (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name            text NOT NULL CHECK (trim(name) <> ''),
    email           text CHECK (email LIKE '%_@_%'),  -- optional: some guests reply by phone
    seat_limit      integer NOT NULL CHECK (seat_limit > 0),

    -- Scrambled (hashed) versions only. Empty until the invitation is sent.
    link_token_hash text UNIQUE,
    password_hash   text UNIQUE,

    created_at      timestamptz NOT NULL DEFAULT now(),

    UNIQUE (id, seat_limit)  -- lets the tables below copy seat_limit safely
);

-- One reply per party.
-- seat_limit is a copy of the party's limit, so the database can check it here.
-- The foreign key keeps the copy correct, even when an admin changes the limit.
CREATE TABLE rsvp (
    party_id      bigint PRIMARY KEY,
    seat_limit    integer NOT NULL,

    main_guest    text NOT NULL CHECK (trim(main_guest) <> ''),
    partner       text CHECK (trim(partner) <> ''),
    kids          integer NOT NULL DEFAULT 0 CHECK (kids >= 0),
    hotel         text CHECK (trim(hotel) <> ''),  -- empty if not at a suggested hotel
    allergy_notes text,

    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),

    UNIQUE (party_id, seat_limit),
    FOREIGN KEY (party_id, seat_limit) REFERENCES party (id, seat_limit)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT rsvp_within_seat_limit
        CHECK (1 + (partner IS NOT NULL)::integer + kids <= seat_limit)
);

-- One row per party for each event, because plans can differ by event.
CREATE TABLE rsvp_event (
    party_id          bigint NOT NULL,
    seat_limit        integer NOT NULL,
    event_id          text NOT NULL CHECK (event_id IN ('welcome-dinner', 'ceremony')),

    attending         boolean NOT NULL,
    adults            integer NOT NULL DEFAULT 0 CHECK (adults >= 0),
    kids              integer NOT NULL DEFAULT 0 CHECK (kids >= 0),
    vegan_meals       integer NOT NULL DEFAULT 0 CHECK (vegan_meals >= 0),
    gluten_free_meals integer NOT NULL DEFAULT 0 CHECK (gluten_free_meals >= 0),
    needs_shuttle     boolean NOT NULL DEFAULT false,

    PRIMARY KEY (party_id, event_id),
    FOREIGN KEY (party_id, seat_limit) REFERENCES rsvp (party_id, seat_limit)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT event_within_seat_limit CHECK (adults + kids <= seat_limit),
    CONSTRAINT attending_matches_headcount CHECK (attending = (adults + kids > 0)),
    -- Checked separately because one person can be both vegan and gluten-free.
    CONSTRAINT meals_within_headcount
        CHECK (vegan_meals <= adults + kids AND gluten_free_meals <= adults + kids),
    CONSTRAINT shuttle_only_if_attending CHECK (attending OR NOT needs_shuttle)
);
