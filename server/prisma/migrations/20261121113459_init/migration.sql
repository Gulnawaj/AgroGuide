-- CreateTable
CREATE TABLE "soil_types" (
    "id" SERIAL NOT NULL,
    "state" TEXT NOT NULL,
    "soil" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "soil_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "land_use" (
    "id" SERIAL NOT NULL,
    "state" TEXT NOT NULL,
    "fertile_area" DOUBLE PRECISION NOT NULL,
    "non_fertile_area" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "land_use_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "state_crops" (
    "id" SERIAL NOT NULL,
    "state" TEXT NOT NULL,
    "crop" TEXT NOT NULL,
    "production" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "state_crops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crop_profitability" (
    "id" SERIAL NOT NULL,
    "state" TEXT NOT NULL,
    "crop" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "profit_per_hectare" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "crop_profitability_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "soil_types_state_idx" ON "soil_types"("state");

-- CreateIndex
CREATE UNIQUE INDEX "land_use_state_key" ON "land_use"("state");

-- CreateIndex
CREATE INDEX "state_crops_state_idx" ON "state_crops"("state");

-- CreateIndex
CREATE INDEX "crop_profitability_state_crop_year_idx" ON "crop_profitability"("state", "crop", "year");
