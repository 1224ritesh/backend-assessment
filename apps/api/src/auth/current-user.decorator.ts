import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
  name: string;
  country: string | null;
  sessionId: string;
  jti: string;
  exp: number;
}

interface RequestWithUser {
  user: AuthenticatedUser;
}

interface GraphQLContext {
  req: RequestWithUser;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const ctx = GqlExecutionContext.create(context);
    const graphqlContext = ctx.getContext<GraphQLContext>();
    return graphqlContext.req.user;
  },
);
