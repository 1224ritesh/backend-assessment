import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { PaymentMethodModel } from './models/payment-method.model.js';
import { CreatePaymentMethodInput } from './dto/payment-method.input.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { PoliciesGuard } from '../casl/policies.guard.js';
import { CheckPolicies } from '../casl/check-policies.decorator.js';

@Resolver(() => PaymentMethodModel)
export class PaymentsResolver {
  constructor(private paymentsService: PaymentsService) {}

  @Query(() => [PaymentMethodModel])
  @UseGuards(GqlAuthGuard)
  async myPaymentMethods(@CurrentUser() user: { id: string }) {
    return this.paymentsService.findByUser(user.id);
  }

  @Query(() => [PaymentMethodModel])
  @UseGuards(GqlAuthGuard, PoliciesGuard)
  @CheckPolicies({ action: 'manage', subject: 'PaymentMethod' })
  async allPaymentMethods() {
    return this.paymentsService.findAll();
  }

  @Mutation(() => PaymentMethodModel)
  @UseGuards(GqlAuthGuard, PoliciesGuard)
  @CheckPolicies({ action: 'manage', subject: 'PaymentMethod' })
  async createPaymentMethod(@Args('input') input: CreatePaymentMethodInput) {
    return this.paymentsService.create(input.userId, input.type, input.last4);
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard, PoliciesGuard)
  @CheckPolicies({ action: 'manage', subject: 'PaymentMethod' })
  async deletePaymentMethod(@Args('id', { type: () => ID }) id: string) {
    await this.paymentsService.delete(id);
    return true;
  }
}
