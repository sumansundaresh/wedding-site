-- How many weeks a party has offered to cat and house sit for. Empty if they haven't offered.
ALTER TABLE party ADD COLUMN cat_sitting_weeks integer CHECK (cat_sitting_weeks IN (1, 2));
