import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { CaslAbilityFactory } from './casl-ability.factory.js';
import { CHECK_POLICIES_KEY, PolicyHandler } from './check-policies.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private caslAbilityFactory: CaslAbilityFactory,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policies =
      this.reflector.get<PolicyHandler[]>(CHECK_POLICIES_KEY, context.getHandler()) || [];

    if (policies.length === 0) return true;

    const ctx = GqlExecutionContext.create(context);
    const user = ctx.getContext().req.user;

    if (!user) throw new ForbiddenException('Not authenticated');

    // Load full user to get country
    const fullUser = await this.prisma.user.findUnique({
      where: { id: user.id },
    });
    if (!fullUser) throw new ForbiddenException('User not found');

    const ability = this.caslAbilityFactory.createForUser(fullUser);

    for (const policy of policies) {
      if (!ability.can(policy.action, policy.subject as any)) {
        throw new ForbiddenException(`Cannot ${policy.action} ${policy.subject}`);
      }
    }

    return true;
  }
}
