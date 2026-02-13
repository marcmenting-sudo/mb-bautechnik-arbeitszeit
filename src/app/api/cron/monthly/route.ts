import { NextResponse } from 'next/server';
import { assertCronSecret, entriesForRange, fetchReportEmails, listWorkers, makeSimplePdf, sendEmailWithPdf } from '../_util';

function previousMonthRangeISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);

  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const monthKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
  return { startISO: iso(start), endISO: iso(end), label: monthKey };
}

export async function POST(req: Request) {
  try {
    assertCronSecret(req);

    const { startISO, endISO, label } = previousMonthRangeISO();
    const company = 'MB Bautechnik';
    const to = await fetchReportEmails();
    const workers = await listWorkers();

    for (const w of workers) {
      const rows = await entriesForRange(w.user_id, startISO, endISO);
      if (!rows.length) continue;

      const pdfBytes = await makeSimplePdf({
        company,
        title: 'Arbeitszeitbericht (Monat)',
        employee: w.name,
        rangeLabel: label,
        rows,
      });

      await sendEmailWithPdf({
        to,
        subject: `${company} – Monatsbericht – ${w.name} – ${label}`,
        text: `Hallo,

anbei der Monatsbericht für ${w.name} (${label}).

Viele Grüße
${company}
`,
        filename: `Monatsbericht_${w.name}_${label}.pdf`,
        pdfBytes,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'error' }, { status: 400 });
  }
}
