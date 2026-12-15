CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "accounts_handle_trgm_idx" ON "accounts" USING gin ("handle" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "accounts_indexed_at_idx" ON "accounts" USING btree ("indexed_at");--> statement-breakpoint
CREATE INDEX "profiles_display_name_trgm_idx" ON "profiles" USING gin ("display_name" gin_trgm_ops);