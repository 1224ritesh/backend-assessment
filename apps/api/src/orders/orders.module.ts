import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service.js';
import { OrdersResolver } from './orders.resolver.js';

@Module({
  providers: [OrdersService, OrdersResolver],
})
export class OrdersModule {}
