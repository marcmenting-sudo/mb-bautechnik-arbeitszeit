import { supabaseServerAdmin } from '@/lib/supabaseClient';

export async function requireAdminFromAuthHeader(req: Request) {
  const auth = req.headers.get('authorization') || '';
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7) : '';
  if (!token) throw new Error('Missing bearer token');

  const adminEmail = (process.env.ADMIN_EMAIL || 'info@mbbautechnik.de').toLowerCase();
  const supa = supabaseServerAdmin();

  const { data, error } = await supa.auth.getUser(token);
  if (error || !data.user) throw new Error('Invalid token');

  const email = (data.user.email || '').toLowerCase();
  if (email !== adminEmail) throw new Error('Not admin');

  return { supa, user: data.user };
}
