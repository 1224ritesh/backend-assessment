import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { accessibleBy } from '@casl/prisma';
import { CaslAbilityFactory, AppAbility } from '../casl/casl-ability.factory.js';

@Injectable()
export class RestaurantsService {
  constructor(
    private prisma: PrismaService,
    private caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async findAll(user: { id: string; role: string; country?: string | null }) {
    const ability: AppAbility = this.caslAbilityFactory.createForUser(user);
    return this.prisma.restaurant.findMany({
      where: (accessibleBy(ability) as { Restaurant: Prisma.RestaurantWhereInput }).Restaurant,
      include: { menuItems: true },
    });
  }

  async findOne(id: string) {
    return this.prisma.restaurant.findUnique({
      where: { id },
      include: { menuItems: true },
    });
  }

  async findOneForUser(id: string, user: { id: string; role: string; country?: string | null }) {
    const ability: AppAbility = this.caslAbilityFactory.createForUser(user);
    return this.prisma.restaurant.findFirst({
      where: {
        id,
        ...(accessibleBy(ability) as { Restaurant: Prisma.RestaurantWhereInput }).Restaurant,
      },
      include: { menuItems: true },
    });
  }
}
