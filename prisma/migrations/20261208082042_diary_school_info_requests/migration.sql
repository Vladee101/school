-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('new', 'in_progress', 'ready', 'rejected');

-- CreateTable
CREATE TABLE "school_info" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "short_name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "hours" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "director" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "school_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grades" (
    "id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "schedule_entry_id" INTEGER NOT NULL,
    "teacher_id" INTEGER,
    "value" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "grades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_requests" (
    "id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "comment" TEXT,
    "status" "RequestStatus" NOT NULL DEFAULT 'new',
    "admin_comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "grades_schedule_entry_id_date_idx" ON "grades"("schedule_entry_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "grades_student_id_schedule_entry_id_date_key" ON "grades"("student_id", "schedule_entry_id", "date");

-- CreateIndex
CREATE INDEX "document_requests_status_created_at_idx" ON "document_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "document_requests_student_id_created_at_idx" ON "document_requests"("student_id", "created_at");

-- AddForeignKey
ALTER TABLE "grades" ADD CONSTRAINT "grades_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grades" ADD CONSTRAINT "grades_schedule_entry_id_fkey" FOREIGN KEY ("schedule_entry_id") REFERENCES "schedule_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grades" ADD CONSTRAINT "grades_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CheckConstraints
ALTER TABLE "grades" ADD CONSTRAINT "grades_value_valid" CHECK ("value" BETWEEN 2 AND 5);
ALTER TABLE "school_info" ADD CONSTRAINT "school_info_singleton" CHECK ("id" = 1);
