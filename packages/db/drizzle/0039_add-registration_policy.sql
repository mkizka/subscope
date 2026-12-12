CREATE TABLE "registration_policy" (
	"id" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"mode" varchar(16) DEFAULT 'inviteCode' NOT NULL,
	"max_members" integer
);
