/*
  Warnings:

  - A unique constraint covering the columns `[userId,eventId]` on the table `tickets` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "tickets_userId_eventId_key" ON "tickets"("userId", "eventId");
