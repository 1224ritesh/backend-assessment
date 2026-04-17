import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CartsService } from './carts.service.js';
import { CartModel } from './models/cart.model.js';
import { AddToCartInput, UpdateCartItemInput } from './dto/cart.input.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';

@Resolver(() => CartModel)
export class CartsResolver {
  constructor(private cartsService: CartsService) {}

  @Query(() => CartModel)
  @UseGuards(GqlAuthGuard)
  async myCart(@CurrentUser() user: { id: string }) {
    return this.cartsService.getOrCreateCart(user.id);
  }

  @Mutation(() => CartModel)
  @UseGuards(GqlAuthGuard)
  async addToCart(@CurrentUser() user: { id: string }, @Args('input') input: AddToCartInput) {
    return this.cartsService.addItem(user.id, input.menuItemId, input.quantity);
  }

  @Mutation(() => CartModel)
  @UseGuards(GqlAuthGuard)
  async updateCartItem(
    @CurrentUser() user: { id: string; role: string; country?: string | null },
    @Args('input') input: UpdateCartItemInput,
  ) {
    return this.cartsService.updateItem(user, input.cartItemId, input.quantity);
  }

  @Mutation(() => CartModel)
  @UseGuards(GqlAuthGuard)
  async clearCart(@CurrentUser() user: { id: string }) {
    return this.cartsService.clearCart(user.id);
  }

  @Query(() => [CartModel])
  @UseGuards(GqlAuthGuard)
  async sharedCarts(@CurrentUser() user: { id: string; role: string; country?: string | null }) {
    return this.cartsService.getSharedCarts(user.id, user.role, user.country);
  }
}
