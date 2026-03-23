import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Role, Country } from '../../generated/prisma/client.js';

registerEnumType(Role, { name: 'Role' });
registerEnumType(Country, { name: 'Country' });

@ObjectType()
export class UserModel {
  @Field(() => ID)
  id!: string;

  @Field()
  email!: string;

  @Field()
  name!: string;

  @Field(() => Role)
  role!: Role;

  @Field(() => Country, { nullable: true })
  country!: Country | null;

  @Field()
  createdAt!: Date;
}
