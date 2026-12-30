import path from 'node:path';
import { createApp } from './app.js';
import { openDb, seedCalendars } from './db.js';

const db = await openDb({ url: process.env.DATABASE_URL, dir: path.join(import.meta.dirname, '../../data/db') });
await seedCalendars(db);
// A syllabus that was being read when the server stopped is marked, not lost.
await db.query("UPDATE syllabi SET status='failed', error='Reading was interrupted' WHERE status='reading'");
const port = Number(process.env.PORT ?? 3000);
createApp(db).listen(port, '127.0.0.1', () => console.log(`Student Compass: http://localhost:${port}`));
