import { mkdir, copyFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const projectUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const publishableKey = process.env.VITE_SUPABASE_ANON_KEY
  || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!projectUrl || !publishableKey) {
  throw new Error('Set the Supabase project URL and publishable key in the Netlify environment variables.');
}
const url = new URL(projectUrl);
if (url.protocol !== 'https:') throw new Error('The Supabase project URL must use HTTPS.');

const output = 'public-site';
await mkdir(output, { recursive: true });
for (const file of ['index.html', 'app.js', 'domain.js', 'style.css', 'backend.js']) {
  await copyFile(file, join(output, file));
}
await writeFile(join(output, 'config.js'),
  'export const projectUrl = ' + JSON.stringify(projectUrl) + ';\n'
  + 'export const publishableKey = ' + JSON.stringify(publishableKey) + ';\n');
console.log('Published site prepared in public-site/');
