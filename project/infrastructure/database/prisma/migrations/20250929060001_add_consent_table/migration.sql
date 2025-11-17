-- CreateTable
CREATE TABLE "public"."Consent" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "consent_type" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "signature_image_url" TEXT,
    "signature_data" TEXT,
    "consent_text_version" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "is_valid" BOOLEAN NOT NULL DEFAULT true,
    "revoked_at" TIMESTAMP(3),
    "revoked_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Consent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Consent_user_id_consent_type_created_at_idx" ON "public"."Consent"("user_id", "consent_type", "created_at");

-- CreateIndex
CREATE INDEX "Consent_consent_type_is_valid_created_at_idx" ON "public"."Consent"("consent_type", "is_valid", "created_at");

-- CreateIndex
CREATE INDEX "Consent_is_valid_created_at_idx" ON "public"."Consent"("is_valid", "created_at");

-- AddForeignKey
ALTER TABLE "public"."Consent" ADD CONSTRAINT "Consent_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
