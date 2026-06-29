import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/internal/prisma.service';

@Injectable()
export class ReserveFlashSaleEventService {
  constructor(private readonly prismaService: PrismaService) {}

  async handle(eventId: number, userId: number) {
    await this.prismaService.client.$transaction(async (tx) => {
      const [event]: any[] = await tx.$queryRaw`
      SELECT * FROM "events" 
      WHERE "id" = ${eventId} 
      FOR UPDATE
      `;

      if (!event) {
        throw Error('this Event Id Not found');
      }

      const isExist = await tx.ticket.findFirst({
        where: { userId: userId, eventId: event.id },
      });

      if (isExist) {
        throw new Error('You are already has ticket for this event');
      }

      if (event.capacity - 1 < 0) {
        throw new Error('Sold Out');
      }

      await tx.event.update({
        where: { id: event.id },
        data: { capacity: { decrement: 1 } },
      });

      await tx.ticket.create({
        data: {
          eventId: eventId,
          userId: userId,
        },
      });
    });
  }
}
