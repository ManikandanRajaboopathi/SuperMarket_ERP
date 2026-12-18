import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class AppController {
  @Get()
  getHealth() {
    return {
      status: 'ok',
      service: 'billing-inventory-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
