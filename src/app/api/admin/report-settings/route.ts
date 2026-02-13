import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminFromAuthHeader } from '../_auth';

const Body = z.object({
  reportEmails: z.array(z.string().email()).min(1),
});

export async function POST(req: Request) {
  try {
    const { supa } = await requireAdminFromAuthHeader(req);
    const body = Body.parse(await req.json());

    const { error } = await supa
      .from('report_settings')
      .upsert({ id: 1, report_emails: body.reportEmails, updated_at: new Date().toISOString() });

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'error' }, { status: 400 });
  }
}
