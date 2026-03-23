import { ObjectType, Field, ID } from '@nestjs/graphql';
import { Country } from '../../generated/prisma/client.js';

@ObjectType()
export class RestaurantModel {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;

  @Field(() => Country)
  country!: Country;

  @Field()
  createdAt!: Date;
}
