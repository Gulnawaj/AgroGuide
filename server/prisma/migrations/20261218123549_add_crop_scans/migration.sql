-- CreateTable
CREATE TABLE "crop_scans" (
    "id" SERIAL NOT NULL,
    "user_id" TEXT,
    "image_url" TEXT NOT NULL,
    "crop_name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "disease_name" TEXT,
    "organic_cure" TEXT,
    "chemical_cure" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crop_scans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "crop_scans_user_id_created_at_idx" ON "crop_scans"("user_id", "created_at");
