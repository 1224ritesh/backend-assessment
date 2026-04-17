import { Injectable } from '@nestjs/common';
import { AbilityBuilder, PureAbility } from '@casl/ability';
import { PrismaQuery, Subjects, createPrismaAbility } from '@casl/prisma';
import {
  User,
  Restaurant,
  MenuItem,
  Cart,
  CartItem,
  Order,
  OrderItem,
  PaymentMethod,
  Country,
} from '../generated/prisma/client.js';
import { Role } from '../generated/prisma/client.js';

type AppSubjects = Subjects<{
  User: User;
  Restaurant: Restaurant;
  MenuItem: MenuItem;
  Cart: Cart;
  CartItem: CartItem;
  Order: Order;
  OrderItem: OrderItem;
  PaymentMethod: PaymentMethod;
}>;

export type AppAbility = PureAbility<[string, AppSubjects], PrismaQuery>;

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: { id: string; role: string; country?: string | null }): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createPrismaAbility);

    if (user.role === Role.ADMIN) {
      // Admin can manage everything
      can('manage', 'Restaurant');
      can('manage', 'MenuItem');
      can('manage', 'Order');
      can('manage', 'PaymentMethod');
      can('manage', 'Cart');
      can('manage', 'User');
    } else if (user.role === Role.MANAGER) {
      // Manager can read restaurants in their country
      if (user.country) {
        can('read', 'Restaurant', { country: user.country as Country });
      }
      can('read', 'MenuItem');
      // Everyone can build an order by adding items to their own cart.
      can('create', 'Order');
      // Checkout is a separate action from building a cart/order draft.
      can('place', 'Order');
      if (user.country) {
        can('read', 'Order', { country: user.country as Country });
        can('update', 'Order', { country: user.country as Country });
      }
      can('read', 'PaymentMethod', { userId: user.id });
      can('manage', 'Cart', { userId: user.id });
      if (user.country) {
        can('manage', 'Cart', { user: { is: { country: user.country as Country } } });
      }
    } else {
      // Member — can read restaurants in their country
      if (user.country) {
        can('read', 'Restaurant', { country: user.country as Country });
      }
      can('read', 'MenuItem');
      // Own cart
      can('manage', 'Cart', { userId: user.id });
      // Members can build an order by adding items, but cannot checkout or cancel.
      can('create', 'Order');
      can('read', 'Order', { userId: user.id });
      // Own payment methods
      can('read', 'PaymentMethod', { userId: user.id });
      if (user.country) {
        can('manage', 'Cart', { user: { is: { country: user.country as Country } } });
      }
    }

    return build();
  }
}
