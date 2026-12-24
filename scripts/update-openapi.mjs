// Saves a copy of the live backend schema, so that types and CI do not need the backend.
import { writeFile } from 'node:fs/promises';

const baseUrl = process.env.VITE_API_URL ?? 'http://localhost:8000';
const response = await fetch(`${baseUrl}/openapi.json`, { signal: AbortSignal.timeout(10_000) });
if (!response.ok) throw new Error(`The backend answered ${response.status}`);

const schema = await response.json();
await writeFile('openapi/openapi.json', `${JSON.stringify(schema, null, 2)}\n`);
console.log(`Saved ${schema.info.title} ${schema.info.version}`);
