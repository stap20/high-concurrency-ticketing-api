import {
  Body,
  Controller,
  HttpStatus,
  Param,
  Post,
  Res,
  Version,
} from '@nestjs/common';
import { ReserveEventService } from './reserve-event.service';
import { ReserveFlashSaleEventService } from './reserve-flashSale-event.service';
import type { Response } from 'express';

@Controller('events')
export class ReserveEventController {
  constructor(
    private readonly optimisticService: ReserveEventService,
    private readonly pessimisticService: ReserveFlashSaleEventService,
  ) {}

  @Post('/:id/reserve/optimistic')
  @Version('1')
  async reserveOptimistic(
    @Res() res: Response,
    @Param('id') eventId: string,
    @Body() body: { userId: number },
  ): Promise<any> {
    try {
      await this.optimisticService.handle(parseInt(eventId, 10), body.userId);
      return res.status(HttpStatus.OK).send('OK');
    } catch (error) {
      return res.status(HttpStatus.CONFLICT).send(error.message);
    }
  }

  @Post('/:id/reserve/pessimistic')
  @Version('1')
  async reservePessimistic(
    @Res() res: Response,
    @Param('id') eventId: string,
    @Body() body: { userId: number },
  ): Promise<any> {
    try {
      await this.pessimisticService.handle(parseInt(eventId, 10), body.userId);
      return res.status(HttpStatus.OK).send('OK');
    } catch (error) {
      return res.status(HttpStatus.CONFLICT).send(error.message);
    }
  }
}
