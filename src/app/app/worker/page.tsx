'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabaseClient';
import { autoBreakMinutes, minutesBetween } from '@/lib/arbzg';

function isoDate(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function fmt(d: string) {
  try {
    return new Intl.DateTimeFormat('de-DE').format(new Date(d));
  } catch {
    return d;
  }
}

export default function WorkerPage() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [userId, setUserId] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [status, setStatus] = useState<string>('');

  const [workDate, setWorkDate] = useState(isoDate());
  const [siteName, setSiteName] = useState('');
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('15:30');
  const [autoBreak, setAutoBreak] = useState(true);
  const [breakMinutes, setBreakMinutes] = useState(30);
  const [note, setNote] = useState('');

  const [recent, setRecent] = useState<any[]>([]);

  const rawMinutes = minutesBetween(startTime, endTime);
  const suggestedBreak = autoBreakMinutes(rawMinutes);
  const usedBreak = autoBreak ? suggestedBreak : Math.max(0, breakMinutes || 0);
  const netMinutes = Math.max(0, rawMinutes - usedBreak);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!session) {
        window.location.href = '/';
        return;
      }
      setUserId(session.user.id);
      setEmail(session.user.email || '');

      // Ensure profile exists (best-effort)
      const { data: prof } = await supabase.from('profiles').select('user_id, role').eq('user_id', session.user.id).maybeSingle();
      if (!prof) {
        // Not invited yet -> block
        setStatus('Dein Konto wurde noch nicht vom Admin freigeschaltet.');
      }

      await loadRecent(session.user.id);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRecent = async (uid: string) => {
    const { data, error } = await supabase
      .from('time_entries')
      .select('id, work_date, site_name, start_time, end_time, break_minutes, auto_break, note, status, created_at')
      .eq('user_id', uid)
      .order('work_date', { ascending: false })
      .limit(25);

    if (error) {
      setStatus(`Fehler beim Laden: ${error.message}`);
      return;
    }
    setRecent(data || []);
  };

  const saveEntry = async () => {
    setStatus('');
    if (!userId) return;
    if (!siteName.trim()) {
      setStatus('Bitte Baustelle eingeben.');
      return;
    }
    if (rawMinutes <= 0) {
      setStatus('Start/Ende prüfen.');
      return;
    }

    const payload = {
      user_id: userId,
      work_date: workDate,
      site_name: siteName.trim(),
      start_time: startTime,
      end_time: endTime,
      auto_break: autoBreak,
      break_minutes: usedBreak,
      note: note.trim() || null,
      status: 'open',
    };

    const { error } = await supabase.from('time_entries').insert(payload);
    if (error) {
      setStatus(`Fehler: ${error.message}`);
      return;
    }
    setNote('');
    setStatus('Gespeichert.');
    await loadRecent(userId);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  return (
    <div className="container">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>Mitarbeiter</h2>
          <div style={{ fontSize: 12, color: '#666' }}>{email}</div>
        </div>
        <div className="row">
          <a className="button secondary" href="/app">Übersicht</a>
          <button className="button secondary" onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>Arbeitszeit erfassen</h3>

        <div className="row">
          <div className="field">
            <label>Datum</label>
            <input className="input" type="date" value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
          </div>
          <div className="field">
            <label>Baustelle</label>
            <input className="input" value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="z.B. Musterstraße 1" />
          </div>
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <div className="field">
            <label>Start</label>
            <input className="input" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div className="field">
            <label>Ende</label>
            <input className="input" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
          <div className="field">
            <label>Pause</label>
            <div className="row" style={{ alignItems: 'center' }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                <input type="checkbox" checked={autoBreak} onChange={(e) => setAutoBreak(e.target.checked)} />
                Automatisch (ArbZG)
              </label>
              <span style={{ fontSize: 12, color: '#666' }}>Vorschlag: {suggestedBreak} min</span>
            </div>
            {!autoBreak ? (
              <input className="input" type="number" value={breakMinutes} onChange={(e) => setBreakMinutes(parseInt(e.target.value || '0', 10))} />
            ) : (
              <div style={{ fontSize: 12, color: '#666' }}>Verwendet: {usedBreak} min</div>
            )}
          </div>
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <div className="field" style={{ flex: 2 }}>
            <label>Notiz (optional)</label>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="optional" />
          </div>
          <div className="field">
            <label>Netto</label>
            <div style={{ padding: '10px 0', fontWeight: 600 }}>
              {(netMinutes / 60).toFixed(2).replace('.', ',')} Stunden
            </div>
          </div>
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <button className="button" onClick={saveEntry}>Speichern</button>
          {status ? <span style={{ color: '#555' }}>{status}</span> : null}
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>Letzte Einträge</h3>
        {recent.length === 0 ? (
          <div style={{ color: '#666' }}>Noch keine Einträge.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Datum</th>
                  <th>Baustelle</th>
                  <th>Start</th>
                  <th>Ende</th>
                  <th>Pause</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td>{fmt(r.work_date)}</td>
                    <td>{r.site_name}</td>
                    <td>{String(r.start_time).slice(0,5)}</td>
                    <td>{String(r.end_time).slice(0,5)}</td>
                    <td>{r.break_minutes} min</td>
                    <td>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
