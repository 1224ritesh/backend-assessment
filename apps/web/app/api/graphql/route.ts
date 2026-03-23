import {
  clearAuthCookies,
  getAccessTokenFromCookies,
  hasUnauthenticatedError,
  refreshSession,
} from '../../../core/auth/server-auth';

const BACKEND_GRAPHQL_URL = process.env['API_GRAPHQL_URL'] ?? 'http://localhost:3001/graphql';

async function forwardRequest(body: string, accessToken?: string | null) {
  return fetch(BACKEND_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
    body,
    cache: 'no-store',
  });
}

export async function POST(request: Request) {
  const body = await request.text();
  const accessToken = await getAccessTokenFromCookies();
  let response = await forwardRequest(body, accessToken);

  if (response.ok) {
    const payload = (await response.clone().json()) as {
      errors?: Array<{ message: string; extensions?: { code?: string } }>;
    };
    if (hasUnauthenticatedError(payload)) {
      const refreshed = await refreshSession();
      if (refreshed) {
        response = await forwardRequest(body, refreshed.accessToken);
      } else {
        await clearAuthCookies();
      }
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: {
      'content-type': response.headers.get('content-type') ?? 'application/json',
    },
  });
}
