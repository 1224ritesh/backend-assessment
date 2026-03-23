import { Resolver, Query, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { MenuItemsService } from './menu-items.service.js';
import { MenuItemModel } from './models/menu-item.model.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator.js';

@Resolver(() => MenuItemModel)
export class MenuItemsResolver {
  constructor(private menuItemsService: MenuItemsService) {}

  @Query(() => [MenuItemModel])
  @UseGuards(GqlAuthGuard)
  async menuItems(
    @CurrentUser() user: AuthenticatedUser,
    @Args('restaurantId', { type: () => ID }) restaurantId: string,
  ) {
    return this.menuItemsService.findByRestaurantForUser(user, restaurantId);
  }
}
