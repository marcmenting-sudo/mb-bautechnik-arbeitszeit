import { Resend } from 'resend';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { supabaseServerAdmin } from '@/lib/supabaseClient';

export function assertCronSecret(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return;
  const got = req.headers.get('x-cron-secret') || new URL(req.url).searchParams.get('secret');
  if (got !== secret) throw new Error('Unauthorized');
}

export async function fetchReportEmails(): Promise<string[]> {
  const supa = supabaseServerAdmin();
  const { data, error } = await supa.from('report_settings').select('report_emails').eq('id', 1).single();
  if (error) throw error;
  return data?.report_emails || ['info@mbbautechnik.de'];
}

export async function listWorkers(): Promise<Array<{ user_id: string; name: string }>> {
  const supa = supabaseServerAdmin();
  const { data, error } = await supa.from('profiles').select('user_id, name, role').eq('role', 'worker');
  if (error) throw error;
  return (data || []).map((x: any) => ({ user_id: x.user_id, name: x.name }));
}

export async function entriesForRange(userId: string, startISO: string, endISO: string) {
  const supa = supabaseServerAdmin();
  const { data, error } = await supa
    .from('time_entries')
    .select('work_date, site_name, start_time, end_time, break_minutes, note')
    .eq('user_id', userId)
    .gte('work_date', startISO)
    .lte('work_date', endISO)
    .order('work_date', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function makeSimplePdf(opts: {
  company: string;
  title: string;
  employee: string;
  rangeLabel: string;
  rows: Array<any>;
}) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontB = await pdf.embedFont(StandardFonts.HelveticaBold);

  let y = 800;
  const draw = (text: string, bold = false, size = 12) => {
    page.drawText(text, { x: 50, y, size, font: bold ? fontB : font, color: undefined });
    y -= size + 6;
  };

  draw(opts.company, true, 18);
  draw(opts.title, true, 14);
  draw(`Mitarbeiter: ${opts.employee}`);
  draw(`Zeitraum: ${opts.rangeLabel}`);
  y -= 6;

  draw('Datum | Baustelle | Start | Ende | Pause | Notiz', true, 11);
  y -= 2;

  for (const r of opts.rows) {
    const line = `${r.work_date} | ${r.site_name} | ${String(r.start_time).slice(0,5)} | ${String(r.end_time).slice(0,5)} | ${r.break_minutes}m | ${(r.note || '').slice(0,40)}`;
    draw(line, false, 10);
    if (y < 60) break; // MVP: 1 Seite
  }

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

export async function sendEmailWithPdf(opts: {
  to: string[];
  subject: string;
  text: string;
  filename: string;
  pdfBytes: Buffer;
}) {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) throw new Error('Missing RESEND_API_KEY');
  const from = process.env.REPORT_FROM_EMAIL || 'reports@mbbautechnik.de';

  const resend = new Resend(resendKey);
  await resend.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    attachments: [
      {
        filename: opts.filename,
        content: opts.pdfBytes.toString('base64'),
      },
    ],
  });
}
