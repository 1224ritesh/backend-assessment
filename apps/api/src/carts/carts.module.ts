import { Module } from '@nestjs/common';
import { CartsService } from './carts.service.js';
import { CartsResolver } from './carts.resolver.js';

@Module({
  providers: [CartsService, CartsResolver],
})
export class CartsModule {}
