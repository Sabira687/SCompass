# Student Compass

Turns syllabi into a checked calendar of deadlines. Capstone Project, Astana IT University.

## Start

Node.js 22 or newer is needed. Nothing else has to be installed: without `DATABASE_URL` an embedded PostgreSQL is used.

```
npm ci
npm start        # http://localhost:3000
npm test
```

Try it with `samples/demo-syllabus.pdf`. It is a made-up scan, `npm run sample` draws it again.

## Proof of concept

```
npm run poc -- --demo            # made-up scan
node poc/run.js <folder> E       # real files, not published
```

Correct answers are in `poc/labels.json`, results in `poc/results/`. `first-run` keeps the results before the improvements.

## Documents

- [Requirements, design and plan](docs/assignment-2.md)
- [Decisions](docs/adr)
- [Diagrams for draw.io](docs/diagrams)
- [AI use log](docs/ai-log.md)

## State

Works: upload, reading of scans, review, calendar. Not ready: sign-in, AI extraction, DOCX, reminders. The server accepts connections only from the same computer.
