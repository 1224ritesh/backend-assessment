import { InputType, Field } from '@nestjs/graphql';
import { IsNotEmpty, IsEnum, Length } from 'class-validator';
import { PaymentMethodType } from '../../generated/prisma/client.js';

@InputType()
export class CreatePaymentMethodInput {
  @Field()
  @IsNotEmpty()
  userId!: string;

  @Field(() => PaymentMethodType)
  @IsEnum(PaymentMethodType)
  type!: PaymentMethodType;

  @Field()
  @Length(4, 4)
  last4!: string;
}
