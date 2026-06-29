import { Module } from '@nestjs/common';
import { HealthController } from '../internal/health.controller';
import { HealthService } from '../internal/health.service';

@Module({
  imports: [],
  providers: [HealthService],
  controllers: [HealthController],
})
export class HealthModule {}
