-- CreateEnum
CREATE TYPE "public"."TimeSlotType" AS ENUM ('BOOKED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "public"."AppointmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULED');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "firebase_uid" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "medical_info" JSONB,
    "cart_items" JSONB,
    "role" TEXT NOT NULL DEFAULT 'user',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "lastLogin" TIMESTAMP(3),
    "specialties" JSONB,
    "bio" TEXT,
    "timezone" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Therapy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "popular" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "duration" INTEGER,
    "category_id" TEXT,
    "benefits" JSONB,
    "status" TEXT,
    "stock" INTEGER,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Therapy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Order" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "total_amount" DECIMAL(10,2) NOT NULL,
    "status" TEXT,
    "stripe_session_id" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Availability" (
    "id" TEXT NOT NULL,
    "staff_id" TEXT NOT NULL,
    "days_of_week" JSONB NOT NULL,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3) NOT NULL,
    "timezone" TEXT NOT NULL,
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_until" TIMESTAMP(3),
    "is_indefinite" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "title" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TimeSlot" (
    "id" TEXT NOT NULL,
    "staff_id" TEXT NOT NULL,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3) NOT NULL,
    "type" "public"."TimeSlotType" NOT NULL DEFAULT 'BLOCKED',
    "block_reason" TEXT,
    "blocked_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimeSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Appointment" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "staff_id" TEXT NOT NULL,
    "service_name" TEXT NOT NULL,
    "service_description" TEXT,
    "time_slot_id" TEXT,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL,
    "customer_timezone" TEXT NOT NULL,
    "status" "public"."AppointmentStatus" NOT NULL DEFAULT 'PENDING',
    "order_id" TEXT,
    "notes" TEXT,
    "zoom_meeting_id" TEXT,
    "zoom_join_url" TEXT,
    "zoom_start_url" TEXT,
    "zoom_password" TEXT,
    "zoom_meeting_number" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."OrderTherapy" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "therapyId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "OrderTherapy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ContactMessage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_firebase_uid_key" ON "public"."User"("firebase_uid");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE INDEX "User_timezone_idx" ON "public"."User"("timezone");

-- CreateIndex
CREATE INDEX "User_firebase_uid_idx" ON "public"."User"("firebase_uid");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "public"."User"("email");

-- CreateIndex
CREATE INDEX "User_role_isActive_is_deleted_idx" ON "public"."User"("role", "isActive", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "public"."Category"("name");

-- CreateIndex
CREATE INDEX "Category_is_deleted_name_idx" ON "public"."Category"("is_deleted", "name");

-- CreateIndex
CREATE INDEX "Therapy_is_deleted_idx" ON "public"."Therapy"("is_deleted");

-- CreateIndex
CREATE INDEX "Therapy_is_deleted_status_idx" ON "public"."Therapy"("is_deleted", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Order_stripe_session_id_key" ON "public"."Order"("stripe_session_id");

-- CreateIndex
CREATE INDEX "Order_user_id_created_at_idx" ON "public"."Order"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "Order_is_deleted_status_created_at_idx" ON "public"."Order"("is_deleted", "status", "created_at");

-- CreateIndex
CREATE INDEX "Availability_staff_id_idx" ON "public"."Availability"("staff_id");

-- CreateIndex
CREATE INDEX "Availability_valid_from_valid_until_idx" ON "public"."Availability"("valid_from", "valid_until");

-- CreateIndex
CREATE INDEX "Availability_isActive_idx" ON "public"."Availability"("isActive");

-- CreateIndex
CREATE INDEX "Availability_timezone_idx" ON "public"."Availability"("timezone");

-- CreateIndex
CREATE INDEX "TimeSlot_staff_id_start_time_idx" ON "public"."TimeSlot"("staff_id", "start_time");

-- CreateIndex
CREATE INDEX "TimeSlot_start_time_end_time_idx" ON "public"."TimeSlot"("start_time", "end_time");

-- CreateIndex
CREATE INDEX "TimeSlot_type_staff_id_idx" ON "public"."TimeSlot"("type", "staff_id");

-- CreateIndex
CREATE UNIQUE INDEX "TimeSlot_staff_id_start_time_key" ON "public"."TimeSlot"("staff_id", "start_time");

-- CreateIndex
CREATE UNIQUE INDEX "Appointment_time_slot_id_key" ON "public"."Appointment"("time_slot_id");

-- CreateIndex
CREATE INDEX "Appointment_customer_id_idx" ON "public"."Appointment"("customer_id");

-- CreateIndex
CREATE INDEX "Appointment_staff_id_is_deleted_start_time_idx" ON "public"."Appointment"("staff_id", "is_deleted", "start_time");

-- CreateIndex
CREATE INDEX "Appointment_service_name_start_time_idx" ON "public"."Appointment"("service_name", "start_time");

-- CreateIndex
CREATE INDEX "Appointment_is_deleted_status_idx" ON "public"."Appointment"("is_deleted", "status");

-- CreateIndex
CREATE INDEX "Appointment_customer_timezone_idx" ON "public"."Appointment"("customer_timezone");

-- CreateIndex
CREATE INDEX "Appointment_zoom_meeting_id_idx" ON "public"."Appointment"("zoom_meeting_id");

-- CreateIndex
CREATE UNIQUE INDEX "OrderTherapy_orderId_therapyId_key" ON "public"."OrderTherapy"("orderId", "therapyId");

-- AddForeignKey
ALTER TABLE "public"."Therapy" ADD CONSTRAINT "Therapy_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Availability" ADD CONSTRAINT "Availability_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TimeSlot" ADD CONSTRAINT "TimeSlot_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Appointment" ADD CONSTRAINT "Appointment_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Appointment" ADD CONSTRAINT "Appointment_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Appointment" ADD CONSTRAINT "Appointment_time_slot_id_fkey" FOREIGN KEY ("time_slot_id") REFERENCES "public"."TimeSlot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Appointment" ADD CONSTRAINT "Appointment_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."OrderTherapy" ADD CONSTRAINT "OrderTherapy_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."OrderTherapy" ADD CONSTRAINT "OrderTherapy_therapyId_fkey" FOREIGN KEY ("therapyId") REFERENCES "public"."Therapy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
