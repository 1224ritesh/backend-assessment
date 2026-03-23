import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNotEmpty, IsInt, Min } from 'class-validator';

@InputType()
export class AddToCartInput {
  @Field()
  @IsNotEmpty()
  menuItemId!: string;

  @Field(() => Int, { defaultValue: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;
}

@InputType()
export class UpdateCartItemInput {
  @Field()
  @IsNotEmpty()
  cartItemId!: string;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  quantity!: number;
}
