import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Country, PaymentMethodType } from '../generated/prisma/client.js';

const COUNTRY_PAYMENT_TYPE_RULES: Record<Country, PaymentMethodType[]> = {
  INDIA: [
    PaymentMethodType.CREDIT_CARD,
    PaymentMethodType.DEBIT_CARD,
    PaymentMethodType.UPI,
    PaymentMethodType.WALLET,
  ],
  AMERICA: [PaymentMethodType.CREDIT_CARD, PaymentMethodType.DEBIT_CARD, PaymentMethodType.WALLET],
};

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  async findByUser(userId: string) {
    return this.prisma.paymentMethod.findMany({ where: { userId } });
  }

  async findAll() {
    return this.prisma.paymentMethod.findMany();
  }

  async create(userId: string, type: PaymentMethodType, last4: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.country) {
      const allowedTypes = COUNTRY_PAYMENT_TYPE_RULES[user.country];
      if (!allowedTypes.includes(type)) {
        throw new BadRequestException(
          `${type.replace('_', ' ')} is not available for ${user.country} users`,
        );
      }
    }

    return this.prisma.paymentMethod.create({
      data: { userId, type, last4 },
    });
  }

  async delete(id: string) {
    return this.prisma.paymentMethod.delete({ where: { id } });
  }
}
