import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/internal/prisma.service';

@Injectable()
export class ReserveEventService {
  constructor(private readonly prismaService: PrismaService) {}

  async handle(eventId: number, userId: number) {
    const event: {
      id: number;
      name: string;
      capacity: number;
      version: number;
    } | null = await this.prismaService.client.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw Error('this Event Id Not found');
    }

    const isExist = await this .prismaService.client.ticket.findFirst({
      where:{userId:userId,eventId:event.id}
    })

    if (isExist) {
      throw new Error('You are already has ticket for this event');
    }

    if (event.capacity - 1 < 0) {
      throw new Error(
        "You can't reserve ticket for this event because it full capacity",
      );
    }

    try {
      await this.prismaService.client.$transaction([
        this.prismaService.client.event.update({
          where: { id: event.id, version: event.version },
          data: {
            version: { increment: 1 },
             capacity: { decrement: 1 },
          },
        }),
        this.prismaService.client.ticket.create({
          data: {
            eventId: eventId,
            userId: userId,
          },
        }),
      ]);
    } catch (error) {
      throw new Error('Someone else is reserving currently');
    }
  }
}
