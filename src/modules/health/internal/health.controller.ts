import { Controller, Get, HttpStatus, Res, Version } from '@nestjs/common';
import { HealthService } from './health.service';
import type { Response } from 'express';


@Controller()
export class HealthController {
  constructor(private readonly healthService: HealthService) { }

  @Get('ready')
  @Version('1')
  async getHealthReport(@Res() res: Response): Promise<any> {
    const result: Array<any> = await this.healthService.getHealth();

    if (result.length) {
      return res.status(HttpStatus.SERVICE_UNAVAILABLE).json(result)
    }

    return res.status(HttpStatus.OK).send('OK');
  }
}
