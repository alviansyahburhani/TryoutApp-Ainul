-- CreateTable
CREATE TABLE "dashboard_banners" (
    "id" TEXT NOT NULL,
    "heading" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "buttonText" TEXT NOT NULL DEFAULT 'Continue Learning',
    "buttonLink" TEXT NOT NULL DEFAULT '/dashboard/modules',
    "imageUrl" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dashboard_banners_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dashboard_banners_isActive_sortOrder_idx" ON "dashboard_banners"("isActive", "sortOrder");
