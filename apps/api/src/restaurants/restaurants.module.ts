import { Module } from '@nestjs/common';
import { RestaurantsService } from './restaurants.service.js';
import { RestaurantsResolver } from './restaurants.resolver.js';

@Module({
  providers: [RestaurantsService, RestaurantsResolver],
})
export class RestaurantsModule {}
