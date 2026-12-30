ALTER TABLE test_attempts ADD COLUMN client_ref TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX test_attempts_client_ref_idx ON test_attempts (client_ref);
