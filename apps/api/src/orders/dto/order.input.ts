import { InputType, Field } from '@nestjs/graphql';
import { IsNotEmpty } from 'class-validator';

@InputType()
export class PlaceOrderInput {
  @Field()
  @IsNotEmpty()
  paymentMethodId!: string;
}

@InputType()
export class UpdateOrderStatusInput {
  @Field()
  @IsNotEmpty()
  orderId!: string;

  @Field()
  @IsNotEmpty()
  status!: string;
}
