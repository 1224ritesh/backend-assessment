import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service.js';
import { OrderModel } from './models/order.model.js';
import { PlaceOrderInput } from './dto/order.input.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator.js';
import { PoliciesGuard } from '../casl/policies.guard.js';
import { CheckPolicies } from '../casl/check-policies.decorator.js';

@Resolver(() => OrderModel)
export class OrdersResolver {
  constructor(private ordersService: OrdersService) {}

  @Query(() => [OrderModel])
  @UseGuards(GqlAuthGuard)
  async orders(@CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.findAll(user);
  }

  @Query(() => OrderModel, { nullable: true })
  @UseGuards(GqlAuthGuard)
  async order(@CurrentUser() user: AuthenticatedUser, @Args('id', { type: () => ID }) id: string) {
    const order = await this.ordersService.findOneForUser(id, user);
    if (!order) return null;
    return this.ordersService.mapOrder(order);
  }

  @Mutation(() => OrderModel)
  @UseGuards(GqlAuthGuard, PoliciesGuard)
  @CheckPolicies({ action: 'place', subject: 'Order' })
  async placeOrder(@CurrentUser() user: AuthenticatedUser, @Args('input') input: PlaceOrderInput) {
    return this.ordersService.createFromCart(user.id, input.paymentMethodId);
  }

  @Mutation(() => OrderModel)
  @UseGuards(GqlAuthGuard, PoliciesGuard)
  @CheckPolicies({ action: 'update', subject: 'Order' })
  async cancelOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Args('orderId', { type: () => ID }) orderId: string,
  ) {
    return this.ordersService.cancelOrder(orderId, user);
  }
}
