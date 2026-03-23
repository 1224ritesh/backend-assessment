import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { accessibleBy } from '@casl/prisma';
import { CaslAbilityFactory, AppAbility } from '../casl/casl-ability.factory.js';

@Injectable()
export class MenuItemsService {
  constructor(
    private prisma: PrismaService,
    private caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async findByRestaurant(restaurantId: string) {
    return this.prisma.menuItem.findMany({ where: { restaurantId } });
  }

  async findByRestaurantForUser(
    user: { id: string; role: string; country?: string | null },
    restaurantId: string,
  ) {
    const ability: AppAbility = this.caslAbilityFactory.createForUser(user);
    const restaurant = await this.prisma.restaurant.findFirst({
      where: {
        id: restaurantId,
        ...(accessibleBy(ability) as { Restaurant: Prisma.RestaurantWhereInput }).Restaurant,
      },
    });

    if (!restaurant) {
      throw new ForbiddenException('Cannot access menu items for this restaurant');
    }

    return this.findByRestaurant(restaurantId);
  }

  async findOne(id: string) {
    return this.prisma.menuItem.findUnique({ where: { id } });
  }
}
