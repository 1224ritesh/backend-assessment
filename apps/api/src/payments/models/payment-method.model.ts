import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { PaymentMethodType } from '../../generated/prisma/client.js';

registerEnumType(PaymentMethodType, { name: 'PaymentMethodType' });

@ObjectType()
export class PaymentMethodModel {
  @Field(() => ID)
  id!: string;

  @Field()
  userId!: string;

  @Field(() => PaymentMethodType)
  type!: PaymentMethodType;

  @Field()
  last4!: string;
}
