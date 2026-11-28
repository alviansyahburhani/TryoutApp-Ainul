-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "domicile" TEXT,
ADD COLUMN     "gender" "Gender",
ADD COLUMN     "institution" TEXT,
ADD COLUMN     "profileCompletedAt" TIMESTAMP(3),
ADD COLUMN     "whatsapp" TEXT;
