import { NextResponse } from 'next/server';
import { assertCronSecret, entriesForRange, fetchReportEmails, listWorkers, makeSimplePdf, sendEmailWithPdf } from '../_util';

function previousWeekRangeISO() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const anyPrev = new Date(today);
  anyPrev.setDate(today.getDate() - 7);

  const day = anyPrev.getDay(); // 0=So
  const mondayOffset = day === 0 ? -6 : 1 - day;

  const start = new Date(anyPrev);
  start.setDate(anyPrev.getDate() + mondayOffset);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { startISO: iso(start), endISO: iso(end), label: `${iso(start)} bis ${iso(end)}` };
}

export async function POST(req: Request) {
  try {
    assertCronSecret(req);

    const { startISO, endISO, label } = previousWeekRangeISO();
    const company = 'MB Bautechnik';
    const to = await fetchReportEmails();
    const workers = await listWorkers();

    for (const w of workers) {
      const rows = await entriesForRange(w.user_id, startISO, endISO);
      if (!rows.length) continue;

      const pdfBytes = await makeSimplePdf({
        company,
        title: 'Arbeitszeitbericht (Woche)',
        employee: w.name,
        rangeLabel: label,
        rows,
      });

      await sendEmailWithPdf({
        to,
        subject: `${company} – Wochenbericht – ${w.name} – ${label}`,
        text: `Hallo,

anbei der Wochenbericht für ${w.name} (${label}).

Viele Grüße
${company}
`,
        filename: `Wochenbericht_${w.name}_${startISO}_${endISO}.pdf`,
        pdfBytes,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'error' }, { status: 400 });
  }
}
