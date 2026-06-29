import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from './modules/prisma/shared/prisma.module';
import { RedisModule } from './modules/redis/shared/redis.module';
import { HealthModule } from './modules/health/shared/health.module';
import { EventModule } from './modules/event/shared/event.module';

@Module({
  imports: [ConfigModule, PrismaModule, RedisModule, HealthModule, EventModule],
})
export class AppModule { }
