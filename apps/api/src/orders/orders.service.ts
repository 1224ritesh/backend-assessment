import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  Prisma,
  Order,
  OrderItem,
  MenuItem,
  OrderStatus,
  Country,
  User,
} from '../generated/prisma/client.js';
import { CaslAbilityFactory, AppAbility } from '../casl/casl-ability.factory.js';
import { accessibleBy } from '@casl/prisma';
import type { AuthenticatedUser } from '../auth/current-user.decorator.js';

type OrderWithItems = Order & {
  user: User;
  items: (OrderItem & { menuItem: MenuItem })[];
};
type OrderAccessUser = Pick<AuthenticatedUser, 'id' | 'role' | 'country'>;
type CheckoutCart = Prisma.CartGetPayload<{
  include: {
    items: {
      include: {
        menuItem: {
          include: { restaurant: true };
        };
      };
    };
  };
}>;

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async findAll(user: OrderAccessUser) {
    const orders = await this.prisma.order.findMany({
      where: this.getAccessibleOrderWhere(user),
      include: { user: true, items: { include: { menuItem: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((order) => this.mapOrder(order));
  }

  async findOne(id: string) {
    return this.prisma.order.findUnique({
      where: { id },
      include: { user: true, items: { include: { menuItem: true } } },
    });
  }

  async findOneForUser(id: string, user: OrderAccessUser) {
    return this.prisma.order.findFirst({
      where: {
        id,
        ...this.getAccessibleOrderWhere(user),
      },
      include: { user: true, items: { include: { menuItem: true } } },
    });
  }

  async createFromCart(userId: string, paymentMethodId: string) {
    await this.assertUserExists(userId);
    await this.assertOwnPaymentMethod(userId, paymentMethodId);

    const cart = await this.loadCheckoutCart(userId);
    const orderCountry = this.getSingleCartCountry(cart);
    const totalAmount = this.calculateCartTotal(cart);

    const order = await this.prisma.order.create({
      data: {
        userId,
        status: OrderStatus.PLACED,
        totalAmount,
        paymentMethodId,
        country: orderCountry,
        items: {
          create: cart.items.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            price: item.menuItem.price,
          })),
        },
      },
      include: { user: true, items: { include: { menuItem: true } } },
    });

    // Clear cart after order
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

    return this.mapOrder(order);
  }

  async cancelOrder(orderId: string, user: Pick<AuthenticatedUser, 'id' | 'role' | 'country'>) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new BadRequestException('Order not found');

    this.assertCanCancelOrder(order, user);

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED },
      include: { user: true, items: { include: { menuItem: true } } },
    });

    return this.mapOrder(updated);
  }

  mapOrder(order: OrderWithItems) {
    return {
      id: order.id,
      user: {
        id: order.user.id,
        email: order.user.email,
        name: order.user.name,
        role: order.user.role,
        country: order.user.country,
        createdAt: order.user.createdAt,
      },
      userId: order.userId,
      status: order.status,
      totalAmount: order.totalAmount,
      paymentMethodId: order.paymentMethodId,
      country: order.country,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({
        id: item.id,
        menuItemId: item.menuItemId,
        menuItemName: item.menuItem?.name ?? '',
        quantity: item.quantity,
        price: item.price,
      })),
    };
  }

  private getAccessibleOrderWhere(user: OrderAccessUser): Prisma.OrderWhereInput {
    const ability: AppAbility = this.caslAbilityFactory.createForUser(user);
    return (accessibleBy(ability) as { Order: Prisma.OrderWhereInput }).Order;
  }

  private async assertUserExists(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) {
      throw new BadRequestException('User not found');
    }
  }

  private async assertOwnPaymentMethod(userId: string, paymentMethodId: string) {
    const paymentMethod = await this.prisma.paymentMethod.findUnique({
      where: { id: paymentMethodId },
      select: { userId: true },
    });

    if (!paymentMethod || paymentMethod.userId !== userId) {
      throw new ForbiddenException('You can only place orders with your own payment methods');
    }
  }

  private async loadCheckoutCart(userId: string): Promise<CheckoutCart> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            menuItem: {
              include: { restaurant: true },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    return cart;
  }

  private getSingleCartCountry(cart: CheckoutCart): Country {
    const cartCountries = Array.from(
      new Set(cart.items.map((item) => item.menuItem.restaurant.country)),
    );

    if (cartCountries.length !== 1) {
      throw new BadRequestException('Cart items must belong to the same country');
    }

    return cartCountries[0];
  }

  private calculateCartTotal(cart: CheckoutCart) {
    return cart.items.reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0);
  }

  private assertCanCancelOrder(
    order: Order,
    user: Pick<AuthenticatedUser, 'id' | 'role' | 'country'>,
  ) {
    if (user.role === 'ADMIN') {
      if (order.status !== OrderStatus.PLACED) {
        throw new BadRequestException('Only placed orders can be cancelled');
      }

      return;
    }

    if (user.role === 'MEMBER') {
      throw new ForbiddenException('Members cannot cancel orders');
    }

    if (!user.country || order.country !== user.country) {
      throw new ForbiddenException('You can only cancel orders in your country');
    }

    if (order.status !== OrderStatus.PLACED) {
      throw new BadRequestException('Only placed orders can be cancelled');
    }
  }
}
