import { mkdir, copyFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';

const files = ['index.html', 'app.js', 'domain.js', 'style.css', 'backend.js', 'config.js'];
for (const file of files) await access(file, constants.R_OK);
await mkdir('public-site', { recursive: true });
for (const file of files) await copyFile(file, join('public-site', file));
console.log('Published files prepared in public-site/');
