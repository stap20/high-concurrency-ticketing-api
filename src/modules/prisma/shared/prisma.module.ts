import { Global, Module } from '@nestjs/common';
import { PrismaService } from '../internal/prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
