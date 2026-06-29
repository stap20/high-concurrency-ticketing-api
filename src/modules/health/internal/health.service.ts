import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/internal/prisma.service';
import { RedisService } from '../../redis/internal/redis.service';

@Injectable()
export class HealthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  private async pingDB(): Promise<any> {
    try {
      await this.prismaService.client.$queryRaw`SELECT 1`;
      return null;
    } catch (error) {
      return { service: 'prisma', reason: error.code };
    }
  }

  private pingRedis(): any {
    if (this.redisService.client.status !== 'ready') {
      return {
        service: 'redis',
        reason: `Connection dropped. Status: ${this.redisService.client.status}`,
      };
    }
    return null;
  }

  async getHealth(): Promise<Array<{ service: string; reason: string }>> {
    const dbRes = await this.pingDB();
    const redisRes = this.pingRedis();
    return [dbRes, redisRes].filter(Boolean);
  }
}
