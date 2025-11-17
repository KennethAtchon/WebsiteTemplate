-- AlterTable
ALTER TABLE "public"."Order" ADD COLUMN     "skip_payment" BOOLEAN NOT NULL DEFAULT false;
