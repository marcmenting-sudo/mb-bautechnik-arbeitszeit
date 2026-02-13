'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabaseClient';

export default function HomePage() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string>('');
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => setSignedIn(!!session));
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  const sendLink = async () => {
    setStatus('');
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/app` },
    });
    if (error) setStatus(`Fehler: ${error.message}`);
    else setStatus('Login-Link wurde gesendet. Bitte E-Mail öffnen.');
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setStatus('Abgemeldet.');
  };

  return (
    <div className="container">
      <div className="card">
        <h1 style={{ marginTop: 0 }}>MB Bautechnik – Arbeitszeit</h1>
        <p style={{ color: '#555' }}>
          Login per <b>Magic Link</b>. Admin: <b>info@mbbautechnik.de</b>.
        </p>

        {signedIn ? (
          <div className="row" style={{ alignItems: 'center' }}>
            <a className="button" href="/app">Zur App</a>
            <button className="button secondary" onClick={logout}>Logout</button>
            {status ? <span style={{ color: '#555' }}>{status}</span> : null}
          </div>
        ) : (
          <>
            <div className="field" style={{ maxWidth: 420 }}>
              <label>E-Mail</label>
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="z.B. mitarbeiter@..." />
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="button" onClick={sendLink} disabled={!email.includes('@')}>Login-Link senden</button>
              {status ? <span style={{ color: '#555' }}>{status}</span> : null}
            </div>
          </>
        )}

        <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '16px 0' }} />
        <p style={{ fontSize: 12, color: '#777' }}>
          Hinweis: Mitarbeiter werden vom Admin eingeladen. Ohne Einladung gibt es keinen Zugriff auf die Worker-Seite.
        </p>
      </div>
    </div>
  );
}
