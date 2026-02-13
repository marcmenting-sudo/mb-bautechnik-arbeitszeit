import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminFromAuthHeader } from '../_auth';

const Body = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

export async function POST(req: Request) {
  try {
    const { supa } = await requireAdminFromAuthHeader(req);
    const body = Body.parse(await req.json());

    const { data, error } = await supa.auth.admin.inviteUserByEmail(body.email, {
      data: { name: body.name, role: 'worker' },
    });
    if (error) throw error;

    // Create profile row (or update)
    const uid = data.user?.id;
    if (uid) {
      await supa.from('profiles').upsert({ user_id: uid, name: body.name, role: 'worker' });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'error' }, { status: 400 });
  }
}
