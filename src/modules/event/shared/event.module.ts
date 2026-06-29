import { Module } from '@nestjs/common';
import { ReserveEventService } from '../internal/reserve-event.service';
import { ReserveEventController } from '../internal/reserve-event.controller';
import { ReserveFlashSaleEventService } from '../internal/reserve-flashSale-event.service';

@Module({
  imports: [],
  providers: [ReserveEventService, ReserveFlashSaleEventService],
  controllers: [ReserveEventController],
})
export class EventModule {}
