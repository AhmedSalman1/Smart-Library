-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('MEMBER', 'LIBRARIAN');

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('ACTIVE', 'RETURNED');

-- CreateEnum
CREATE TYPE "FineStatus" AS ENUM ('UNPAID', 'PAID');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'MEMBER',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "books" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "isbn" TEXT,
    "category" TEXT NOT NULL,
    "total_copies" INTEGER NOT NULL,
    "available_copies" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loans" (
    "id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "status" "LoanStatus" NOT NULL DEFAULT 'ACTIVE',
    "borrowed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_at" TIMESTAMPTZ NOT NULL,
    "returned_at" TIMESTAMPTZ,
    "returned_by_librarian_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fines" (
    "id" UUID NOT NULL,
    "loan_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "late_days" INTEGER NOT NULL,
    "amount_egp" INTEGER NOT NULL,
    "status" "FineStatus" NOT NULL DEFAULT 'UNPAID',
    "paid_at" TIMESTAMPTZ,
    "paid_by_librarian_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "fines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "books_isbn_key" ON "books"("isbn");

-- CreateIndex
CREATE INDEX "books_category_idx" ON "books"("category");

-- CreateIndex
CREATE INDEX "books_available_copies_idx" ON "books"("available_copies");

-- CreateIndex
CREATE INDEX "books_title_idx" ON "books"("title");

-- CreateIndex
CREATE INDEX "books_author_idx" ON "books"("author");

-- CreateIndex
CREATE INDEX "loans_member_id_status_idx" ON "loans"("member_id", "status");

-- CreateIndex
CREATE INDEX "loans_status_due_at_idx" ON "loans"("status", "due_at");

-- CreateIndex
CREATE UNIQUE INDEX "fines_loan_id_key" ON "fines"("loan_id");

-- CreateIndex
CREATE INDEX "fines_member_id_status_idx" ON "fines"("member_id", "status");

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans_returned_by_librarian_id_fkey" FOREIGN KEY ("returned_by_librarian_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fines" ADD CONSTRAINT "fines_loan_id_fkey" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fines" ADD CONSTRAINT "fines_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fines" ADD CONSTRAINT "fines_paid_by_librarian_id_fkey" FOREIGN KEY ("paid_by_librarian_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain Integrity Constraints (Engineering/database.md Section 3)
ALTER TABLE "books"
    ADD CONSTRAINT "books_total_copies_non_negative_check"
    CHECK ("total_copies" >= 0);

ALTER TABLE "books"
    ADD CONSTRAINT "books_available_copies_bounds_check"
    CHECK ("available_copies" >= 0 AND "available_copies" <= "total_copies");

CREATE UNIQUE INDEX "loans_active_member_book_key"
    ON "loans"("member_id", "book_id")
    WHERE "status" = 'ACTIVE';

ALTER TABLE "loans"
    ADD CONSTRAINT "loans_return_audit_consistency_check"
    CHECK (
        ("status" = 'ACTIVE' AND "returned_at" IS NULL AND "returned_by_librarian_id" IS NULL)
        OR ("status" = 'RETURNED' AND "returned_at" IS NOT NULL AND "returned_by_librarian_id" IS NOT NULL)
    );

ALTER TABLE "fines"
    ADD CONSTRAINT "fines_late_days_amount_check"
    CHECK ("late_days" >= 1 AND "amount_egp" = "late_days" * 5);

ALTER TABLE "fines"
    ADD CONSTRAINT "fines_payment_audit_consistency_check"
    CHECK (
        ("status" = 'UNPAID' AND "paid_at" IS NULL AND "paid_by_librarian_id" IS NULL)
        OR ("status" = 'PAID' AND "paid_at" IS NOT NULL AND "paid_by_librarian_id" IS NOT NULL)
    );
