import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Cart, CartItem, Country, MenuItem, Restaurant, Role } from '../generated/prisma/client.js';

type CartWithItems = Cart & {
  items: (CartItem & { menuItem: MenuItem & { restaurant: Restaurant } })[];
};

type CartWithItemsAndUser = CartWithItems & {
  user: {
    name: string;
  };
};

type CartActor = {
  id: string;
  role: string;
  country?: string | null;
};

@Injectable()
export class CartsService {
  constructor(private prisma: PrismaService) {}

  async getOrCreateCart(userId: string) {
    let cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { menuItem: { include: { restaurant: true } } } } },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId },
        include: { items: { include: { menuItem: { include: { restaurant: true } } } } },
      });
    }

    return this.mapCart(cart);
  }

  async addItem(userId: string, menuItemId: string, quantity: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const menuItem = await this.prisma.menuItem.findUnique({
      where: { id: menuItemId },
      include: { restaurant: true },
    });

    if (!menuItem) {
      throw new BadRequestException('Menu item not found');
    }

    if (user && user.country && menuItem.restaurant.country !== user.country) {
      throw new BadRequestException('Cannot add items from restaurants outside your country');
    }

    const cart = await this.ensureCart(userId);

    const existingItems = await this.prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { menuItem: { include: { restaurant: true } } },
    });
    const existingCountries = new Set(
      existingItems.map((item) => item.menuItem.restaurant.country),
    );

    if (existingCountries.size > 0 && !existingCountries.has(menuItem.restaurant.country)) {
      throw new BadRequestException('Cart can only contain items from one country at a time');
    }

    await this.prisma.cartItem.upsert({
      where: { cartId_menuItemId: { cartId: cart.id, menuItemId } },
      create: { cartId: cart.id, menuItemId, quantity },
      update: { quantity: { increment: quantity } },
    });

    return this.getOrCreateCart(userId);
  }

  async updateItem(actor: CartActor, cartItemId: string, quantity: number) {
    const cartItem = await this.prisma.cartItem.findUnique({
      where: { id: cartItemId },
      include: {
        cart: true,
        menuItem: {
          include: {
            restaurant: true,
          },
        },
      },
    });

    if (!cartItem) {
      throw new BadRequestException('Cart item not found');
    }

    const canModifyOwn = cartItem.cart.userId === actor.id;
    const canModifyAsAdmin = actor.role === Role.ADMIN;
    const canModifySharedByCountry =
      (actor.role === Role.MANAGER || actor.role === Role.MEMBER) &&
      !!actor.country &&
      cartItem.menuItem.restaurant.country === actor.country;

    if (!canModifyOwn && !canModifyAsAdmin && !canModifySharedByCountry) {
      throw new ForbiddenException('Cannot modify this cart item');
    }

    if (quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id: cartItemId } });
    } else {
      await this.prisma.cartItem.update({
        where: { id: cartItemId },
        data: { quantity },
      });
    }

    return this.getCartById(cartItem.cartId);
  }

  async clearCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (cart) {
      await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
    return this.getOrCreateCart(userId);
  }

  private async ensureCart(userId: string) {
    return this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  private async getCartById(cartId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: { include: { menuItem: { include: { restaurant: true } } } } },
    });

    if (!cart) {
      throw new BadRequestException('Cart not found');
    }

    return this.mapCart(cart);
  }

  private mapCart(cart: CartWithItems) {
    const items = cart.items.map((item) => ({
      id: item.id,
      menuItemId: item.menuItemId,
      menuItemName: item.menuItem.name,
      menuItemPrice: item.menuItem.price,
      quantity: item.quantity,
    }));

    const total = items.reduce((sum, item) => sum + item.menuItemPrice * item.quantity, 0);

    const country = cart.items[0]?.menuItem.restaurant.country ?? null;

    return { id: cart.id, userId: cart.userId, items, total, country };
  }

  async getSharedCarts(userId: string, role: string, country?: string | null) {
    if (role === Role.ADMIN) {
      const carts = await this.prisma.cart.findMany({
        where: { userId: { not: userId } },
        include: {
          items: { include: { menuItem: { include: { restaurant: true } } } },
          user: true,
        },
      });
      return carts.map((cart) => this.mapCartWithUser(cart));
    }

    if ((role === Role.MANAGER || role === Role.MEMBER) && country) {
      const carts = await this.prisma.cart.findMany({
        where: {
          userId: { not: userId },
          //prettier-ignore
          items: { some: { menuItem: { restaurant: { country: country as Country} } } },
        },
        include: {
          items: { include: { menuItem: { include: { restaurant: true } } } },
          user: true,
        },
      });
      return carts.map((cart) => this.mapCartWithUser(cart));
    }

    return [];
  }

  private mapCartWithUser(cart: CartWithItemsAndUser) {
    const mapped = this.mapCart(cart);
    return { ...mapped, userName: cart.user.name };
  }
}
