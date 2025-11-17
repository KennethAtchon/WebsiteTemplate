-- CreateEnum
CREATE TYPE "public"."ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED');

-- AlterTable
ALTER TABLE "public"."Therapy" ADD COLUMN     "average_rating" DECIMAL(3,2),
ADD COLUMN     "review_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "public"."Review" (
    "id" TEXT NOT NULL,
    "therapy_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "comment" TEXT NOT NULL,
    "order_id" TEXT,
    "is_verified_purchase" BOOLEAN NOT NULL DEFAULT false,
    "status" "public"."ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "helpful_count" INTEGER NOT NULL DEFAULT 0,
    "not_helpful_count" INTEGER NOT NULL DEFAULT 0,
    "moderated_by" TEXT,
    "moderated_at" TIMESTAMP(3),
    "moderation_notes" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ReviewHelpfulVote" (
    "id" TEXT NOT NULL,
    "review_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "is_helpful" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewHelpfulVote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Review_therapy_id_status_is_deleted_created_at_idx" ON "public"."Review"("therapy_id", "status", "is_deleted", "created_at");

-- CreateIndex
CREATE INDEX "Review_user_id_is_deleted_idx" ON "public"."Review"("user_id", "is_deleted");

-- CreateIndex
CREATE INDEX "Review_is_verified_purchase_status_idx" ON "public"."Review"("is_verified_purchase", "status");

-- CreateIndex
CREATE INDEX "Review_status_created_at_idx" ON "public"."Review"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "Review_user_id_therapy_id_order_id_key" ON "public"."Review"("user_id", "therapy_id", "order_id");

-- CreateIndex
CREATE INDEX "ReviewHelpfulVote_review_id_idx" ON "public"."ReviewHelpfulVote"("review_id");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewHelpfulVote_review_id_user_id_key" ON "public"."ReviewHelpfulVote"("review_id", "user_id");

-- CreateIndex
CREATE INDEX "Therapy_average_rating_review_count_idx" ON "public"."Therapy"("average_rating", "review_count");

-- AddForeignKey
ALTER TABLE "public"."Review" ADD CONSTRAINT "Review_therapy_id_fkey" FOREIGN KEY ("therapy_id") REFERENCES "public"."Therapy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Review" ADD CONSTRAINT "Review_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Review" ADD CONSTRAINT "Review_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ReviewHelpfulVote" ADD CONSTRAINT "ReviewHelpfulVote_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "public"."Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
