-- Contact categories follow the account (apps + web share one pick list).
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "contactTags" TEXT NOT NULL DEFAULT '';

-- The scanned business-card photo of a contact, so it reaches every device.
CREATE TABLE IF NOT EXISTS "ContactCardImage" (
    "contactId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT 'image/jpeg',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContactCardImage_pkey" PRIMARY KEY ("contactId")
);

DO $$ BEGIN
    ALTER TABLE "ContactCardImage" ADD CONSTRAINT "ContactCardImage_contactId_fkey"
        FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
