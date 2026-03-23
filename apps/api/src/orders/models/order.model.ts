import { ObjectType, Field, ID, Float, Int, registerEnumType } from '@nestjs/graphql';
import { OrderStatus, Country } from '../../generated/prisma/client.js';
import { UserModel } from '../../auth/models/user.model.js';

registerEnumType(OrderStatus, { name: 'OrderStatus' });

@ObjectType()
export class OrderItemModel {
  @Field(() => ID)
  id!: string;

  @Field()
  menuItemId!: string;

  @Field()
  menuItemName!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => Float)
  price!: number;
}

@ObjectType()
export class OrderModel {
  @Field(() => ID)
  id!: string;

  @Field(() => UserModel)
  user!: UserModel;

  @Field()
  userId!: string;

  @Field(() => OrderStatus)
  status!: OrderStatus;

  @Field(() => [OrderItemModel])
  items!: OrderItemModel[];

  @Field(() => Float)
  totalAmount!: number;

  @Field({ nullable: true })
  paymentMethodId?: string;

  @Field(() => Country)
  country!: Country;

  @Field()
  createdAt!: Date;
}
