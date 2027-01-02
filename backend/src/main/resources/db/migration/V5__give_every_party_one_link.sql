-- Every party gets one permanent link as soon as it is added, and admins can look it up again.
-- The code is 32 random characters, so it can't be guessed. Links made before this stop working,
-- because only scrambled versions of them were kept.
ALTER TABLE party
    ADD COLUMN link_code text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
    DROP COLUMN link_token_hash,
    DROP COLUMN password_hash;
