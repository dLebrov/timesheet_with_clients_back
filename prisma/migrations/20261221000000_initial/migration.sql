CREATE TYPE "Role" AS ENUM ('teacher', 'doctor');
CREATE TYPE "Theme" AS ENUM ('light', 'dark');
CREATE TYPE "Status" AS ENUM ('processed', 'canceled', 'pending');

CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "surname" VARCHAR(50) NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "role" "Role" NOT NULL,
    "avatarUrl" VARCHAR(2048),
    "theme" "Theme" NOT NULL DEFAULT 'dark',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "clients" (
    "id" SERIAL NOT NULL, "userId" INTEGER NOT NULL,
    "surname" VARCHAR(50), "name" VARCHAR(50) NOT NULL, "birthDate" DATE,
    "grade" VARCHAR(20),
    "group" VARCHAR(50), "description" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "subjects" (
    "id" SERIAL NOT NULL, "userId" INTEGER NOT NULL, "name" VARCHAR(50) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "client_subjects" (
    "id" SERIAL NOT NULL, "clientId" INTEGER NOT NULL, "subjectId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "client_subjects_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "services" (
    "id" SERIAL NOT NULL, "userId" INTEGER NOT NULL, "name" VARCHAR(255) NOT NULL,
    "defaultPrice" INTEGER, "duration" INTEGER NOT NULL DEFAULT 60,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "services_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "services_duration_check" CHECK ("duration" > 0),
    CONSTRAINT "services_default_price_check" CHECK ("defaultPrice" IS NULL OR "defaultPrice" >= 0)
);
CREATE TABLE "record_series" (
    "id" SERIAL NOT NULL, "ownerId" INTEGER NOT NULL, "clientId" INTEGER NOT NULL,
    "serviceId" INTEGER NOT NULL, "startDate" DATE NOT NULL,
    "duration" INTEGER NOT NULL, "timezone" VARCHAR(64) NOT NULL DEFAULT 'Europe/Moscow',
    "slots" JSONB NOT NULL, "until" DATE NOT NULL,
    "price" INTEGER, "description" VARCHAR(500), "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "record_series_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "record_series_duration_check" CHECK ("duration" > 0),
    CONSTRAINT "record_series_price_check" CHECK ("price" IS NULL OR "price" >= 0)
);
CREATE TABLE "records" (
    "id" SERIAL NOT NULL, "ownerId" INTEGER NOT NULL, "clientId" INTEGER NOT NULL,
    "serviceId" INTEGER NOT NULL, "seriesId" INTEGER,
    "recurrenceOriginalStart" TIMESTAMPTZ(3),
    "status" "Status" NOT NULL DEFAULT 'pending', "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "description" VARCHAR(500), "price" INTEGER,
    "startsAt" TIMESTAMPTZ(3) NOT NULL, "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "records_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "records_time_range_check" CHECK ("endsAt" > "startsAt"),
    CONSTRAINT "records_price_check" CHECK ("price" IS NULL OR "price" >= 0)
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE INDEX "users_createdAt_idx" ON "users"("createdAt");
CREATE INDEX "clients_userId_createdAt_idx" ON "clients"("userId", "createdAt");
CREATE INDEX "clients_userId_name_idx" ON "clients"("userId", "name");
CREATE UNIQUE INDEX "subjects_userId_name_key" ON "subjects"("userId", "name");
CREATE INDEX "subjects_userId_idx" ON "subjects"("userId");
CREATE UNIQUE INDEX "client_subjects_clientId_subjectId_key" ON "client_subjects"("clientId", "subjectId");
CREATE INDEX "client_subjects_subjectId_idx" ON "client_subjects"("subjectId");
CREATE UNIQUE INDEX "services_userId_name_key" ON "services"("userId", "name");
CREATE INDEX "services_userId_isActive_idx" ON "services"("userId", "isActive");
CREATE INDEX "record_series_ownerId_isActive_idx" ON "record_series"("ownerId", "isActive");
CREATE INDEX "record_series_clientId_idx" ON "record_series"("clientId");
CREATE INDEX "record_series_serviceId_idx" ON "record_series"("serviceId");
CREATE UNIQUE INDEX "records_seriesId_recurrenceOriginalStart_key" ON "records"("seriesId", "recurrenceOriginalStart");
CREATE INDEX "records_ownerId_startsAt_idx" ON "records"("ownerId", "startsAt");
CREATE INDEX "records_ownerId_status_startsAt_idx" ON "records"("ownerId", "status", "startsAt");
CREATE INDEX "records_clientId_startsAt_idx" ON "records"("clientId", "startsAt");
CREATE INDEX "records_serviceId_idx" ON "records"("serviceId");

ALTER TABLE "clients" ADD CONSTRAINT "clients_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "client_subjects" ADD CONSTRAINT "client_subjects_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "client_subjects" ADD CONSTRAINT "client_subjects_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "services" ADD CONSTRAINT "services_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "record_series" ADD CONSTRAINT "record_series_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "record_series" ADD CONSTRAINT "record_series_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "record_series" ADD CONSTRAINT "record_series_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "records" ADD CONSTRAINT "records_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "records" ADD CONSTRAINT "records_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "records" ADD CONSTRAINT "records_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "records" ADD CONSTRAINT "records_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "record_series"("id") ON DELETE SET NULL ON UPDATE CASCADE;
