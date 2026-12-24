// Serves Aden's level badges only to a signed-in family account.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://bwkmdrxypsizbmscdlta.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_1P7n0sB-Ak1B0jlApU7HjA_NMpdRhOX';
const NAMES = new Set(['starter', 'challenger', 'master', 'genius', 'entrance', 'entrancehd', 'classroom', 'classroomhd', 'subject', 'subjecthd']);

export default async function handler(req, res) {
  const name = String(req.query.level || '').toLowerCase();
  const kid = String(req.query.kid || 'aden').toLowerCase();
  if (!NAMES.has(name) || !['aden', 'chloe', 'home'].includes(kid)) return res.status(404).end();
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).end();
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token } });
  if (!r.ok) return res.status(401).end();
  const file = await readFile(path.join(process.cwd(), 'api', '_badges', kid === 'home' ? (name === 'entrancehd' ? 'entrance-hd.webp' : 'entrance.webp') : name.startsWith('classroom') ? `${kid}-classroom${name.endsWith('hd') ? '-hd' : ''}.webp` : name.startsWith('subject') ? `${kid}-subject${name.endsWith('hd') ? '-hd' : ''}.webp` : kid === 'chloe' ? `chloe-${name}.webp` : `${name}.webp`));
  res.setHeader('Content-Type', 'image/webp');
  res.setHeader('Cache-Control', 'private, max-age=86400');
  return res.status(200).send(file);
}
