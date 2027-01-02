-- The day an admin marked a party's link as shared. Empty until then.
ALTER TABLE party ADD COLUMN link_shared_on date;
