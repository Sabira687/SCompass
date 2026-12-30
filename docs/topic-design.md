# Student Compass: topic notes and MVP priorities

Capstone Project, individual work. First written on 2026-12-20 in Russian, translated and tidied up on 2026-12-26.

## Why

Information about a trimester is spread across syllabi in different formats and general university documents. Syllabi often give deadlines as weeks ("Week 2"), and the exact date appears later in Moodle. Students copy dates into a calendar by hand and have to keep them up to date.

## Users

- **Student**: uploads their own syllabi and, if needed, extra documents.
- **Administrator**: maintains the shared base of university documents, using only public files or files that instructors agree to share.

## How it works

1. The student enters the trimester start date and uploads syllabi (PDF or DOCX).
2. The system extracts graded items, weights, deadlines, exams and key rules. Each item keeps a quote from the source.
3. A deadline such as "Week 2" becomes an estimated date range in the calendar.
4. When the instructor announces the exact date, the student sets it and the app sends reminders.
5. The student can correct, add and delete items. The syllabus text is kept and edited items are marked.
6. Official university rules are read-only for students.
7. A chat answers questions about the documents and shows the source.

## Data levels

| Level | Source | Who can edit |
|---|---|---|
| Official | Shared university documents | Administrator only |
| Syllabus | Syllabi uploaded by the student | Student; the original text is kept |
| Personal | Notes, exact dates, extra tasks | Student |

## Priorities

| Priority | Features |
|---|---|
| Must (MVP) | Sign-up and roles; PDF/DOCX upload; extraction with source quotes; week-to-date conversion; review and edit screen with history; exact dates; shared calendar for all courses; email reminders; .ics export |
| Should | University document base and chat with citations; Moodle calendar import with suggested matches; course card with the grading formula; week workload view; grade calculator |
| Could | Warning about two exams on one day; Telegram reminders |
| Out of scope | Mobile app; scanned or handwritten documents; Moodle plugin or direct Moodle API access; sharing data between students |

## Options considered

- **A (chosen): syllabus extraction and calendar at the core, chat as an addition.** Easy to measure, because each date is either found correctly or not, and closest to the actual problem.
- **B: document chat at the core.** Harder to evaluate and less helpful with deadlines.
- **C: everything at once.** Too much for one person in 150 hours.

## Stack

React, Node.js with Express, PostgreSQL with pgvector, a hosted language model API, FullCalendar, Docker, GitHub Actions. The reasons and alternatives are in Section 4 of the PA1 report.
