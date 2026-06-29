-- AlterTable
CREATE SEQUENCE events_id_seq;
ALTER TABLE "events" ALTER COLUMN "id" SET DEFAULT nextval('events_id_seq');
ALTER SEQUENCE events_id_seq OWNED BY "events"."id";

-- AlterTable
CREATE SEQUENCE tickets_id_seq;
ALTER TABLE "tickets" ALTER COLUMN "id" SET DEFAULT nextval('tickets_id_seq');
ALTER SEQUENCE tickets_id_seq OWNED BY "tickets"."id";
