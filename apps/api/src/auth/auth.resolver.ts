import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthPayload } from './models/auth-payload.model.js';
import { UserModel } from './models/user.model.js';
import { LoginInput, RefreshTokenInput } from './dto/auth.input.js';
import { GqlAuthGuard } from './gql-auth.guard.js';
import { CurrentUser } from './current-user.decorator.js';
import { PoliciesGuard } from '../casl/policies.guard.js';
import { CheckPolicies } from '../casl/check-policies.decorator.js';

@Resolver()
export class AuthResolver {
  constructor(private authService: AuthService) {}

  @Mutation(() => AuthPayload)
  async login(@Args('input') input: LoginInput) {
    return this.authService.login(input.email, input.password);
  }

  @Mutation(() => AuthPayload)
  async refreshToken(@Args('input') input: RefreshTokenInput) {
    return this.authService.refreshTokens(input.refreshToken);
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard)
  async logout(@CurrentUser() user: { id: string; sessionId: string; jti: string; exp: number }) {
    return this.authService.logout(user.id, user.sessionId, user.jti, user.exp);
  }

  @Query(() => UserModel)
  @UseGuards(GqlAuthGuard)
  async me(@CurrentUser() user: { id: string }) {
    return this.authService.findById(user.id);
  }

  @Query(() => [UserModel])
  @UseGuards(GqlAuthGuard, PoliciesGuard)
  @CheckPolicies({ action: 'manage', subject: 'User' })
  async allUsers() {
    return this.authService.findAll();
  }
}
