import { Resolver, Query, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { RestaurantsService } from './restaurants.service.js';
import { RestaurantModel } from './models/restaurant.model.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator.js';

@Resolver(() => RestaurantModel)
export class RestaurantsResolver {
  constructor(private restaurantsService: RestaurantsService) {}

  @Query(() => [RestaurantModel])
  @UseGuards(GqlAuthGuard)
  async restaurants(@CurrentUser() user: AuthenticatedUser) {
    return this.restaurantsService.findAll(user);
  }

  @Query(() => RestaurantModel, { nullable: true })
  @UseGuards(GqlAuthGuard)
  async restaurant(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', { type: () => ID }) id: string,
  ) {
    return this.restaurantsService.findOneForUser(id, user);
  }
}
