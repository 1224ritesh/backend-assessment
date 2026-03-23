import { ObjectType, Field, ID, Int, Float, registerEnumType } from '@nestjs/graphql';
import { Country } from '../../generated/prisma/client.js';

registerEnumType(Country, { name: 'Country' });

@ObjectType()
export class CartItemModel {
  @Field(() => ID)
  id!: string;

  @Field()
  menuItemId!: string;

  @Field()
  menuItemName!: string;

  @Field(() => Float)
  menuItemPrice!: number;

  @Field(() => Int)
  quantity!: number;
}

@ObjectType()
export class CartModel {
  @Field(() => ID)
  id!: string;

  @Field()
  userId!: string;

  @Field(() => [CartItemModel])
  items!: CartItemModel[];

  @Field(() => Float)
  total!: number;

  @Field(() => Country, { nullable: true })
  country!: Country | null;
}
