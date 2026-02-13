'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabaseClient';

function parseEmails(s: string) {
  return s.split(',').map((x) => x.trim()).filter((x) => x.length > 0);
}
function isValidEmail(email: string) {
  if (!email || email.includes(' ')) return false;
  const at = email.indexOf('@');
  if (at <= 0) return false;
  const dot = email.lastIndexOf('.');
  if (dot <= at + 1) return false;
  if (dot >= email.length - 1) return false;
  return true;
}

export default function AdminPage() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [sessionEmail, setSessionEmail] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [status, setStatus] = useState('');

  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');

  const [emailInput, setEmailInput] = useState('info@mbbautechnik.de');
  const [savedEmailInput, setSavedEmailInput] = useState('info@mbbautechnik.de');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const emails = useMemo(() => parseEmails(emailInput), [emailInput]);
  const invalid = useMemo(() => emails.filter((e) => !isValidEmail(e)), [emails]);
  const emailsOk = emails.length > 0 && invalid.length === 0;

  const savedEmails = useMemo(() => parseEmails(savedEmailInput), [savedEmailInput]);
  const savedInvalid = useMemo(() => savedEmails.filter((e) => !isValidEmail(e)), [savedEmails]);
  const savedOk = savedEmails.length > 0 && savedInvalid.length === 0;

  const hasUnsaved = emailInput.trim() !== savedEmailInput.trim();

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!session) {
        window.location.href = '/';
        return;
      }
      setSessionEmail(session.user.email || '');
      setAccessToken(session.access_token);

      // best-effort load saved report settings via service role is not available client-side
      // so we just keep local saved state for now; in real app we'd GET report_settings via admin route.
    })();
  }, [supabase]);

  const logout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const invite = async () => {
    setStatus('');
    if (!empName.trim() || !empEmail.trim()) {
      setStatus('Bitte Name + E-Mail eingeben.');
      return;
    }
    const res = await fetch('/api/admin/invite', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ name: empName.trim(), email: empEmail.trim() }),
    });
    const json = await res.json();
    if (!json.ok) {
      setStatus(`Fehler: ${json.error}`);
      return;
    }
    setEmpName('');
    setEmpEmail('');
    setStatus('Einladung gesendet.');
  };

  const saveReportEmails = async () => {
    setStatus('');
    if (!emailsOk) return;
    const res = await fetch('/api/admin/report-settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ reportEmails: emails }),
    });
    const json = await res.json();
    if (!json.ok) {
      setStatus(`Fehler: ${json.error}`);
      return;
    }
    setSavedEmailInput(emailInput);
    setLastSavedAt(new Date());
    setStatus('Report-Empfänger gespeichert.');
  };

  return (
    <div className="container">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>Admin</h2>
          <div style={{ fontSize: 12, color: '#666' }}>{sessionEmail}</div>
        </div>
        <div className="row">
          <a className="button secondary" href="/app">Übersicht</a>
          <button className="button secondary" onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>Mitarbeiter anlegen (nur Admin)</h3>
        <div className="row">
          <div className="field">
            <label>Name</label>
            <input className="input" value={empName} onChange={(e) => setEmpName(e.target.value)} />
          </div>
          <div className="field">
            <label>E-Mail</label>
            <input className="input" value={empEmail} onChange={(e) => setEmpEmail(e.target.value)} placeholder="mitarbeiter@..." />
          </div>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="button" onClick={invite} disabled={!accessToken}>Einladung senden</button>
          <span style={{ color: '#666', fontSize: 12 }}>
            Der Mitarbeiter erhält einen Magic-Link per E-Mail.
          </span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>Empfänger für Stundenberichte</h3>

        <div className="field" style={{ maxWidth: 680 }}>
          <label>E-Mails (Komma getrennt)</label>
          <input
            className={`input ${emailsOk ? '' : 'bad'}`}
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="info@mbbautechnik.de, buchhaltung@mbbautechnik.de"
          />
          {!emailsOk ? (
            <div style={{ color: '#b00020', fontSize: 12 }}>Ungültig: {invalid.join(', ') || '(leer)'}</div>
          ) : (
            <div style={{ color: '#666', fontSize: 12 }}>OK</div>
          )}
        </div>

        <div className="row" style={{ marginTop: 10, alignItems: 'center' }}>
          <button className="button" onClick={saveReportEmails} disabled={!emailsOk || !hasUnsaved}>Speichern</button>
          {hasUnsaved ? <span style={{ fontSize: 12, color: '#666' }}>nicht gespeichert</span> : null}
          <span style={{ fontSize: 12, color: '#666' }}>
            Gespeichert: <b>{savedEmails.join(', ')}</b> {savedOk ? '' : '(ungültig)'}
          </span>
          <span style={{ fontSize: 12, color: '#666' }}>
            {lastSavedAt ? `Zuletzt: ${new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' }).format(lastSavedAt)}` : 'Noch nicht gespeichert'}
          </span>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '16px 0' }} />

        <div style={{ fontSize: 12, color: '#666' }}>
          Testmail: In dieser MVP-Version wird die Testmail über die Cron-Endpunkte ausgelöst (siehe README). In der nächsten Iteration bauen wir einen "Testmail senden" Button, der eine Test-PDF verschickt.
        </div>
      </div>

      {status ? (
        <div style={{ marginTop: 12, color: '#555' }}>{status}</div>
      ) : null}
    </div>
  );
}
