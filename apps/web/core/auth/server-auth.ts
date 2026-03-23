import 'server-only';

import { cookies } from 'next/headers';

import type { AuthUser } from './auth-types';

const BACKEND_GRAPHQL_URL = process.env['API_GRAPHQL_URL'] ?? 'http://localhost:3001/graphql';
const ACCESS_TOKEN_COOKIE = 'access-token';
const REFRESH_TOKEN_COOKIE = 'refresh-token';
const ACCESS_TOKEN_MAX_AGE = 60 * 15;
const REFRESH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7;

type GraphQLError = {
  message: string;
  extensions?: { code?: string };
};

type GraphQLResult<T> = {
  data?: T;
  errors?: GraphQLError[];
};

type BackendResponse<T> = {
  status: number;
  payload: GraphQLResult<T>;
};

type AuthPayload = {
  login?: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
  };
  refreshToken?: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
  };
  logout?: boolean;
  me?: AuthUser | null;
};

const LOGIN_MUTATION = `mutation Login($input: LoginInput!) {
  login(input: $input) {
    accessToken
    refreshToken
    user {
      id
      email
      name
      role
      country
    }
  }
}`;

const REFRESH_MUTATION = `mutation RefreshToken($input: RefreshTokenInput!) {
  refreshToken(input: $input) {
    accessToken
    refreshToken
    user {
      id
      email
      name
      role
      country
    }
  }
}`;

const LOGOUT_MUTATION = `mutation Logout {
  logout
}`;

const ME_QUERY = `query Me {
  me {
    id
    email
    name
    role
    country
  }
}`;

function getCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env['NODE_ENV'] === 'production',
    path: '/',
    maxAge,
  };
}

async function callBackend<T>(
  query: string,
  variables?: object,
  accessToken?: string,
): Promise<BackendResponse<T>> {
  const response = await fetch(BACKEND_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  });

  return {
    status: response.status,
    payload: (await response.json()) as GraphQLResult<T>,
  };
}

function getErrorMessage(payload: GraphQLResult<unknown>, fallback: string) {
  return payload.errors?.[0]?.message ?? fallback;
}

export function hasUnauthenticatedError(payload: GraphQLResult<unknown>) {
  return payload.errors?.some((error) => error.extensions?.code === 'UNAUTHENTICATED') ?? false;
}

export async function setAuthCookies(accessToken: string, refreshToken: string) {
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, accessToken, getCookieOptions(ACCESS_TOKEN_MAX_AGE));
  cookieStore.set(REFRESH_TOKEN_COOKIE, refreshToken, getCookieOptions(REFRESH_TOKEN_MAX_AGE));
}

export async function clearAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, '', { ...getCookieOptions(0), maxAge: 0 });
  cookieStore.set(REFRESH_TOKEN_COOKIE, '', { ...getCookieOptions(0), maxAge: 0 });
}

export async function getAccessTokenFromCookies() {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
}

export async function getRefreshTokenFromCookies() {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value ?? null;
}

export async function loginWithPassword(email: string, password: string) {
  const result = await callBackend<AuthPayload>(LOGIN_MUTATION, { input: { email, password } });
  const payload = result.payload.data?.login;

  if (!payload) {
    throw new Error(getErrorMessage(result.payload, 'Login failed'));
  }

  await setAuthCookies(payload.accessToken, payload.refreshToken);
  return payload.user;
}

export async function logoutCurrentSession() {
  const accessToken = await getAccessTokenFromCookies();

  if (accessToken) {
    await callBackend<AuthPayload>(LOGOUT_MUTATION, undefined, accessToken).catch(() => undefined);
  }

  await clearAuthCookies();
}

export async function refreshSession() {
  const refreshToken = await getRefreshTokenFromCookies();

  if (!refreshToken) {
    await clearAuthCookies();
    return null;
  }

  const result = await callBackend<AuthPayload>(REFRESH_MUTATION, {
    input: { refreshToken },
  });
  const payload = result.payload.data?.refreshToken;

  if (!payload) {
    await clearAuthCookies();
    return null;
  }

  await setAuthCookies(payload.accessToken, payload.refreshToken);
  return payload;
}

export async function loadSessionUser() {
  const accessToken = await getAccessTokenFromCookies();

  if (accessToken) {
    const meResult = await callBackend<AuthPayload>(ME_QUERY, undefined, accessToken);
    if (meResult.payload.data?.me) {
      return meResult.payload.data.me;
    }

    if (!hasUnauthenticatedError(meResult.payload)) {
      await clearAuthCookies();
      return null;
    }
  }

  const refreshed = await refreshSession();
  if (!refreshed) {
    return null;
  }

  const meResult = await callBackend<AuthPayload>(ME_QUERY, undefined, refreshed.accessToken);
  if (meResult.payload.data?.me) {
    return meResult.payload.data.me;
  }

  await clearAuthCookies();
  return null;
}
