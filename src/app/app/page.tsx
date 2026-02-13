'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabaseClient';

export default function AppEntry() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<string>('/');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!session) {
        setTarget('/');
        setLoading(false);
        return;
      }

      const { data: prof } = await supabase.from('profiles').select('role').eq('user_id', session.user.id).maybeSingle();
      const role = prof?.role || (session.user.email?.toLowerCase() === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'info@mbbautechnik.de').toLowerCase() ? 'admin' : 'worker');

      setTarget(role === 'admin' ? '/app/admin' : '/app/worker');
      setLoading(false);
    })();
  }, [supabase]);

  useEffect(() => {
    if (!loading && target) window.location.href = target;
  }, [loading, target]);

  return (
    <div className="container">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Weiterleitung…</h2>
        <p style={{ color: '#555' }}>{loading ? 'Bitte warten' : `→ ${target}`}</p>
      </div>
    </div>
  );
}
