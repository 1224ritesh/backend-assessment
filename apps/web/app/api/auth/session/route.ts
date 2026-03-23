import { NextResponse } from 'next/server';

import { loadSessionUser } from '../../../../core/auth/server-auth';

export async function GET() {
  const user = await loadSessionUser();
  return NextResponse.json({ user });
}
