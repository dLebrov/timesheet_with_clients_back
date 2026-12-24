ALTER TABLE "services"
ADD COLUMN "subjectId" INTEGER,
ADD COLUMN "category" VARCHAR(100);

CREATE INDEX "services_subjectId_idx" ON "services"("subjectId");

ALTER TABLE "services"
ADD CONSTRAINT "services_subjectId_fkey"
FOREIGN KEY ("subjectId") REFERENCES "subjects"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
