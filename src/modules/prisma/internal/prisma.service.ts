import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly client: PrismaClient;

  constructor(private readonly configService: ConfigService) {
    const pool = new Pool({
      connectionString: this.configService.get<string>('DATABASE_URL'),
      connectionTimeoutMillis: 2000,
    });
    this.client = new PrismaClient({ adapter: new PrismaPg(pool) });
  }

  async onModuleDestroy() {
    console.log('Shutting down DB connection');
    await this.client.$disconnect();
  }
}
