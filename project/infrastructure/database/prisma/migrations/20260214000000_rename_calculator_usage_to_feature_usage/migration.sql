-- Rename calculator_usage to feature_usage (template-agnostic usage model)
ALTER TABLE "calculator_usage" RENAME TO "feature_usage";

ALTER TABLE "feature_usage" RENAME COLUMN "calculation_type" TO "feature_type";
ALTER TABLE "feature_usage" RENAME COLUMN "calculation_time" TO "usage_time_ms";

-- Rename index (optional; PostgreSQL renames with table in some versions)
-- Drop old FK constraint name and recreate if needed (FK is preserved on table rename)
ALTER TABLE "feature_usage" RENAME CONSTRAINT "calculator_usage_user_id_fkey" TO "feature_usage_user_id_fkey";
