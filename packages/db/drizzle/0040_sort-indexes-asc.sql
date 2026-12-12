DROP INDEX "feed_items_account_sort_idx";--> statement-breakpoint
DROP INDEX "likes_account_sort_idx";--> statement-breakpoint
DROP INDEX "likes_subject_sort_idx";--> statement-breakpoint
DROP INDEX "notifications_recipient_sort_idx";--> statement-breakpoint
DROP INDEX "posts_reply_parent_sort_idx";--> statement-breakpoint
DROP INDEX "reposts_subject_sort_idx";--> statement-breakpoint
CREATE INDEX "feed_items_account_sort_idx" ON "feed_items" USING btree ("account_did","sort_at");--> statement-breakpoint
CREATE INDEX "likes_account_sort_idx" ON "likes" USING btree ("account_did","sort_at");--> statement-breakpoint
CREATE INDEX "likes_subject_sort_idx" ON "likes" USING btree ("subject_uri","sort_at");--> statement-breakpoint
CREATE INDEX "notifications_recipient_sort_idx" ON "notifications" USING btree ("recipient_did","sort_at");--> statement-breakpoint
CREATE INDEX "posts_reply_parent_sort_idx" ON "posts" USING btree ("reply_parent_uri","sort_at");--> statement-breakpoint
CREATE INDEX "reposts_subject_sort_idx" ON "reposts" USING btree ("subject_uri","sort_at");