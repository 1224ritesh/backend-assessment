import { NextResponse } from 'next/server';

import { logoutCurrentSession } from '../../../../core/auth/server-auth';

export async function POST() {
  await logoutCurrentSession();
  return NextResponse.json({ success: true });
}
