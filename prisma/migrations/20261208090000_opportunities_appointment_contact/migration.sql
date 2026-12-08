-- Tasks are Opportunities in the apps: a priority and tags.
DO $$ BEGIN
    CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM';
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "tags" TEXT NOT NULL DEFAULT '';

-- An appointment can be with one of the user's contacts.
ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "contactId" TEXT;
CREATE INDEX IF NOT EXISTS "Appointment_contactId_idx" ON "Appointment"("contactId");

DO $$ BEGIN
    ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_contactId_fkey"
        FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
