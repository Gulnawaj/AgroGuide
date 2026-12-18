-- CreateTable
CREATE TABLE "crop_stats" (
    "id" SERIAL NOT NULL,
    "crop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "year" TEXT NOT NULL,
    "season" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "value" DOUBLE PRECISION,
    "unit" TEXT,
    "major_crops" TEXT,
    "source" TEXT,
    "metadata" JSONB,

    CONSTRAINT "crop_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "crop_stats_state_crop_year_metric_idx" ON "crop_stats"("state", "crop", "year", "metric");
