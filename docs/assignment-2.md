# 1. Scope of the Report

The report continues Assignment 1 (PA1) [1]. The problem, objectives O1-O5, related work, baseline, technology stack and success criteria are taken from it and are not repeated. The requirements were checked against five real syllabi and the academic calendar for 2026-2027.

Repository: https://github.com/Sabira687/SCompass

Task board: https://github.com/users/Sabira687/projects/1

Submission version: tag `pa2` in the repository.

## 1.1 Changes Since Assignment 1

- **Printed scans are supported.** In PA1 they were out of scope, but all five syllabi and the calendar turned out to be scans without a text layer.
- **The administrator enters the academic calendar.** The student only picks a year and a trimester, because the dates are the same for the whole year group.
- **A task can have two deadlines,** submission and defence, as in two of the five syllabi.
- **The Midterm shows one working scenario,** as Assignment 2 requires. The MVP itself is unchanged.
- **Account deletion and protection from hidden instructions in files are added,** because the system stores personal data and passes text to an AI model.

# 2. Software Requirements Specification

## 2.1 Main Scenario and Terms

Figure 1 shows the core scenario. It is marked "Core" in the backlog and has to work at the Midterm.

![Core scenario](diagrams/01-core-scenario.png)

An item is a graded task, an exam or a course rule. A draft becomes confirmed only after the student checks it against its quote. Syllabi rarely contain dates, so a deadline goes through the states in Figure 2.

![States of a deadline (winter trimester, week 2)](diagrams/02-deadline-states.png)

There are two roles. The student works with their own syllabi and items. The administrator maintains calendars and university documents.

FR marks functional requirements, BR business rules, NFR quality requirements, SEC security and privacy. Must is the MVP, Should comes later. Values with a star (*) were not in PA1 and may be adjusted after testing.

## 2.2 Business Rules

Table: Business rules

| ID | Rule |
|---|---|
| BR-01 | Week 1 is the calendar week with the first teaching day. A teaching week runs from Monday to Saturday. Example: Start on 7 Sep 2026: Week 2 is 14-19 Sep. |
| BR-02 | A break takes whole weeks* and moves the weeks after it. Public holidays do not move anything. Example: Test case: a break on 12-17 Oct moves Week 6 to 19-24 Oct. |
| BR-03 | Several weeks run from the start of the first one to the end of the last one. Example: Weeks 3-4 are 21 Sep-3 Oct. |
| BR-04 | An exact date replaces the estimated range. The old range stays in the history. Example: After setting 18 Sep, only 18 Sep is shown. |
| BR-05 | Reminders are sent three days and one day before an exact deadline, only for confirmed items. Example: Deadline 18 Sep 18:00: emails on 15 and 17 Sep at 18:00. |
| BR-06 | A date without a time means 23:59* in Astana (Asia/Almaty time zone). Example: 18 Sep means 18 Sep 23:59. |
| BR-07 | Only the administrator changes official data. Only the owner changes their own items. |
| BR-08 | Editing an item never changes its source quote. |
| BR-09 | The AI model finds the text and the week. The date is calculated by code. |
| BR-10 | Course weight is the share of points in the attestation multiplied by the weight of that attestation. If the attestation grade is an average, all its tasks weigh the same. Example: 40 of 100 points at 30% is 12%. Three averaged tasks are 10% each. |
| BR-11 | If there is no week, the calendar is used: midterm and end-term mean the control week, final exam means the exam period, and a task with only an attestation gets the whole period. Example: Fall 2026: midterm 5-10 Oct, end-term 9-14 Nov, exam 16-28 Nov. |
| BR-12 | A score calculated from other tasks is not a deadline. Example: A midterm that is the average of four assignments is not shown in the calendar. |

## 2.3 Functional Requirements

Table: Functional requirements

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-01 | A student can sign up with an email and password, sign in and sign out. | A new account works, a repeated email is rejected. After sign-out, private pages ask to sign in again. | Must |
| FR-02 | There are two roles. Sign-up always creates a student. | Asking for the administrator role during sign-up still creates a student. | Must |
| FR-03 | The student picks a year of study and a trimester and gets its dates. | For third year, fall 2026, the dates follow BR-01 to BR-03 and BR-11. Without a calendar the student sees a message, and items stay undated until it is added. | Must, Core |
| FR-04 | The student creates a course and uploads a PDF or DOCX syllabus up to 10 MB*. | Both formats are accepted. Other or larger files are rejected with a reason. | Must, Core |
| FR-05 | The system reads printed scans as well as files with normal text. | Every page of the five samples gives text. At least 95%* of weeks and points in the grading tables are read correctly. | Must, Core |
| FR-06 | The system finds graded tasks, weights, deadlines, exams and course rules. | F1 is at least 0.90 on 10-15 syllabi and higher than both PA1 baselines. A task mentioned twice becomes one item. | Must, Core |
| FR-07 | Every found item has a source quote, and the student can open its page. | The quote is really on that page. If not, the item is marked "source not verified". | Must, Core |
| FR-08 | If extraction fails, the student can try again or add items by hand. | With the AI provider off, the file is kept and both options work. Trying again creates no duplicates. | Must |
| FR-09 | The system turns weeks, attestation periods and exam periods into dates. | All unit tests pass, including a break and a week that crosses the new year (winter Week 4: 28 Dec 2026-2 Jan 2027). | Must, Core |
| FR-10 | If there is nothing to calculate a date from, the item stays undated. | "Final week" and "three days before the exam" go to a separate list with the original wording. No date is made up. | Must, Core |
| FR-11 | The student checks each draft item next to its quote and confirms, corrects or deletes it. | Only confirmed items get into the calendar. | Must, Core |
| FR-12 | The student can edit a confirmed item. | The item is marked "edited" and its quote stays the same. | Must |
| FR-13 | The student can add their own tasks and notes and delete any item. | An added item is marked "personal". Deleting an item cancels its reminders. | Must |
| FR-14 | The system keeps the history of changes. | Every change of title, weight or date is saved with the old value, new value and time. | Must |
| FR-15 | The student can set or change an exact date. | The calendar and reminders switch to the new date. | Must |
| FR-16 | One calendar shows all courses. | With five courses every confirmed dated item is shown once. Estimated and exact dates look different, and not only by colour. | Must, Core |
| FR-17 | The system sends email reminders. | Each email goes out within 5 minutes of its time and only once. Reminders for past times are not sent. | Must |
| FR-18 | The calendar can be exported as an .ics file. | Google Calendar opens the file. Exact dates are correct, estimated ones are marked. | Must |
| FR-19 | The administrator adds, replaces and removes university documents. | After a replacement the chat uses only the new version. | Should |
| FR-20 | The student asks questions about university documents and their own syllabi and gets answers with citations. | At least 80% of 50 test questions get an answer with a correct citation. | Should |
| FR-21 | If the answer is not in the documents, the chat says so. | This works for at least 9 of 10* such questions. | Should |
| FR-22 | The student imports exact dates from a Moodle calendar link. | Nothing changes until the student confirms the match. | Should |
| FR-23 | A course card shows the grading formula and the weight of each task. | Weights follow BR-10. If the points do not add up, there is a warning. | Should |
| FR-24 | A week view shows how much is due each week. | The totals match a manual count. | Should |
| FR-25 | A calculator shows the final exam score needed for a target grade. | With 0.3 / 0.3 / 0.4, scores 80 and 70 and target 75, the answer is 75. | Should |
| FR-26 | The system says which pages it could not read. | For a blank page the student sees its number and can add items by hand. | Must |
| FR-27 | A task can have a submission date and a defence date. | "Submission week 2, defence week 3" gives two date ranges, and each can get its own exact date. | Must |
| FR-28 | The system shows when a syllabus contradicts itself. | Two different rules for late work are shown side by side, and the student picks one. | Should |
| FR-29 | The administrator enters and corrects the academic calendar: year of study, first teaching day, number of weeks, control weeks, exam period and breaks. | Both teaching trimesters from Appendix B can be entered. Missing or impossible dates are rejected. | Must, Core |
| FR-30 | A correction in the calendar reaches all students who use it. | For two test students the estimated dates move, exact dates stay, and both see a notice. | Must |

## 2.4 Quality, Security and Privacy Requirements

All of them have priority Must.

Table: Quality, security and privacy requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| NFR-01 | Setting up a trimester is quick. | Five courses take at most 10 minutes and less time than doing it by hand, tested with 5-8 students. |
| NFR-02 | It works without instructions. | At least 80% of the test students finish without help (4 of 5 in PA1). |
| NFR-03 | Extraction does not take long. | 9 of 10* syllabi up to 20 pages* are ready within 60 seconds*, and progress is shown. |
| NFR-04 | Pages open quickly. | With 100* items, 95%* of calendar requests finish within 1 second*. |
| NFR-05 | The site works on a laptop and a phone. | The Core scenario works in Chrome and Safari at 375 and 1280 px* wide. |
| NFR-06 | A restart does not lose reminders. | After a server restart each planned reminder is still sent once. |
| NFR-07 | The project starts from the repository. | On a clean computer with Docker, the README steps start the app and the tests. |
| NFR-08 | Date calculation can be tested on its own. | These tests run without the database, network or AI. |
| SEC-01 | Passwords are stored only as salted hashes. | There is no plain password in the database or logs. |
| SEC-02 | Session cookies are protected. | Cookies are HTTP-only, Secure and SameSite. |
| SEC-03 | A student sees only their own data. | Requests with another student's IDs are rejected. |
| SEC-04 | Students cannot change official data. | All such attempts through the API are rejected. |
| SEC-05 | Text in a file is never treated as a command. | A test syllabus with a hidden instruction for the AI changes nothing. |
| SEC-06 | The student is told that files go to an outside AI provider. | The notice also asks not to upload other people's personal data. Upload starts only after the student agrees. |
| SEC-07 | Only the needed data is stored: email, password hash, files, items, history and reminder settings. | A check of the database finds no other personal fields. |
| SEC-08 | A student can delete a syllabus or the whole account. | After that, no files, items or reminders are left. |
| SEC-09 | Secret keys are not in the repository or the browser. | A secret scan finds nothing. |

## 2.5 Limits and Open Questions

- Handwritten pages and phone photos are not supported. The first version reads English syllabi.
- One week given for a task is treated as the submission week.
- It is not known whether the university's Moodle allows calendar export (FR-22).
- Permission of instructors to use their syllabi for testing has to be obtained.

# 3. Product Backlog

The backlog is kept on the task board, one issue per item with the same ID. "Left" is the estimate of the remaining work after the first implementation, "After" shows dependencies. All items have one owner, since the project is individual.

Table: Product backlog

| ID | Item | Requirements | Priority | Done when | Hours | Left | After |
|---|---|---|---|---|---|---|---|
| B-01 | Project setup: database, Docker, CI | NFR-07, NFR-08, SEC-07, SEC-09 | Must, Core | The app and tests start from the README (AT-20, AT-22) | 9 | 4 | - |
| B-02 | Sign-up, roles and access to own data | FR-01, FR-02, SEC-01, SEC-02, SEC-03 | Must | A student sees only their own data (AT-01, AT-02, AT-03) | 9 | 9 | B-01 |
| B-03 | Academic calendar: entry by the administrator, selection by the student | FR-03, FR-29, SEC-04 | Must, Core | Trimester dates appear after selection (AT-02, AT-04) | 6 | 4 | B-01 |
| B-04 | Week and period conversion | FR-09, FR-10 | Must, Core | All date tests pass (AT-06, AT-07) | 5 | 0 | B-01 |
| B-05 | Syllabus upload and AI notice | FR-04, SEC-06 | Must, Core | Valid files are saved, others rejected (AT-08) | 4 | 2 | B-01 |
| B-06 | Text recognition for scans | FR-05, FR-26 | Must, Core | The sample scans are read (AT-09) | 8 | 0 | B-05 |
| B-07 | Item extraction with source quotes | FR-06, FR-07, SEC-05 | Must, Core | Draft items have checked quotes (AT-10, AT-11, AT-19) | 15 | 10 | B-06 |
| B-08 | Submission and defence dates, retry after failure | FR-08, FR-27 | Must | Both dates are saved, a retry works (AT-12, AT-13) | 7 | 5 | B-04, B-07 |
| B-09 | Review screen | FR-11 | Must, Core | Items can be confirmed, corrected, deleted (AT-14) | 6 | 1 | B-07 |
| B-10 | Calendar for all courses | FR-16, NFR-05 | Must, Core | Confirmed items are shown (AT-14, AT-21) | 6 | 2 | B-04, B-09 |
| B-11 | Editing, own items, history, exact dates | FR-12, FR-13, FR-14, FR-15 | Must | Changes are saved with history (AT-15, AT-16) | 9 | 9 | B-09 |
| B-12 | Email reminders | FR-17, NFR-06 | Must | Reminders are sent on time and once (AT-17) | 6 | 6 | B-11 |
| B-13 | Calendar export (.ics) | FR-18 | Must | The file opens in Google Calendar (AT-18) | 3 | 3 | B-10 |
| B-14 | Recalculation after a calendar correction | FR-30 | Must | Estimated items are updated (AT-05) | 3 | 1 | B-03, B-10 |
| B-15 | Deletion of a syllabus or account | SEC-08 | Must | No user data remains (AT-20) | 3 | 3 | B-02, B-05 |
| B-16 | Deployment and speed check | NFR-03, NFR-04 | Must | The deployed app meets the time limits (AT-21) | 4 | 4 | B-10 |
| B-17 | Annotation, baselines and test with students | FR-06, NFR-01, NFR-02 | Must | Results are recorded (AT-10, AT-23) | 20 | 20 | B-10, B-11 |
| B-18 | Documentation and reports | - | Must | Reports are submitted | 10 | 10 | - |
| B-19 | Official documents and chat with citations | FR-19, FR-20, FR-21 | Should | 80% of citations are correct (AT-24) | 16 | 16 | B-06 |
| B-20 | Moodle import, course card, week view, calculator, contradictions | FR-22, FR-23, FR-24, FR-25, FR-28 | Should | The linked tests pass (AT-25, AT-26) | 19 | 19 | B-10, B-11 |

Must features take 103 hours in total, against 86 in PA1. The difference comes from scans, the academic calendar, defence dates and account deletion.

# 4. Risk Register and Evaluation Protocol

## 4.1 Risk Register

Probability: 1 is up to 10%, 2 is 11-30%, 3 is 31-50%, 4 is 51-70%, 5 is more. Impact: 1 is a small problem, 3 delays a feature, 5 breaks the main scenario. Rating is probability multiplied by impact: 1-5 low, 6-14 medium, 15-25 high. The owner of all risks is the author.

![Risk matrix after the proof of concept](diagrams/08-risk-matrix.png)

Table: Risk register

| ID | Cause and consequence | Rating | Response and trigger | Expected loss |
|---|---|---|---|---|
| R-01 | Technical. Tables in scans are read with mistakes; the main scenario stops | 2 (20%) x 5 = 10 | Mitigate: lines erased before OCR, student review. Trigger: below 95% on new files | 0.20 x 12 h = 2.4 h |
| R-02 | Data. Syllabi differ too much from each other; tasks are missed | 3 (35%) x 4 = 12 | Mitigate: AI extraction, quote check. Trigger: F1 below 0.90 | 0.35 x 10 h = 3.5 h |
| R-03 | Schedule. 93 hours are left for six weeks; features come late | 4 (60%) x 4 = 16 | Mitigate: Core first, chat and B-20 only with spare time. Trigger: Core takes 20% longer than planned | 0.60 x 15 h = 9.0 h |
| R-04 | Data. Only five syllabi so far, use not approved; weak accuracy result | 3 (40%) x 4 = 12 | Mitigate: ask instructors in Week 5, add made-up files. Trigger: fewer than 10 files in Week 7 | 0.40 x 6 h = 2.4 h |
| R-05 | Financial. Repeated AI requests; the $10 limit is exceeded | 2 (25%) x 2 = 4 | Mitigate: save results, set a spending limit. Trigger: $5 spent before the Midterm | 0.25 x $10 = $2.50 |
| R-06 | Financial. Free hosting is too weak for OCR; paid hosting is needed | 2 (30%) x 2 = 4 | Accept: two months at $5. Trigger: free limits reached | 0.30 x $10 = $3.00 |
| R-07 | Security. An access check is forgotten; data of another student is visible | 2 (15%) x 5 = 10 | Mitigate: access tests on every push. Trigger: AT-03 fails | 0.15 x 8 h = 1.2 h |
| R-08 | Resource. One developer; illness or overload stops the work | 2 (20%) x 4 = 8 | Mitigate: small tasks, frequent commits. Trigger: three working days without progress | 0.20 x 15 h = 3.0 h |
| R-09 | Technical. A long scan takes over 60 seconds on a weak server | 3 (50%) x 3 = 9 | Mitigate: progress on screen, pages read in parallel. Trigger: 20 pages take over 60 seconds after deployment | 0.50 x 4 h = 2.0 h |

Total expected loss is 23.5 hours and $5.50. The probabilities are expert estimates, not statistics. For R-07 only repair time is counted, because the cost of a data leak cannot be estimated reliably.

**Changes after the proof of concept.** The probability of R-01 fell from 40% to 20%, so its rating changed from 15 to 10. R-09 was added, because reading takes about 3 seconds per page even on a laptop.

## 4.2 Contingency for R-01

R-01 has the highest impact, so it has a separate plan. If accuracy on new syllabi falls below 95%, images of the pages with grading tables go to the AI model instead of the OCR text.

- **Scope:** the Core scenario stays, the chat (B-19) is dropped.
- **Architecture:** only the Reading component changes. Its output, words with positions, stays the same. The notice to the student (SEC-06) must mention page images.
- **Schedule:** 12 more hours in Weeks 6-7, covered by the 16 hours of B-19.
- **Cost:** images are larger than text, but the $10 limit stays. When it is reached, students enter items by hand next to the page.

## 4.3 Evaluation Protocol

Targets and baselines come from PA1 and are fixed before measurement.

- **Extraction (O1):** 10-15 syllabi with answers marked by hand. Target: F1 at least 0.90 and above both baselines. Evidence: answers, outputs, script.
- **Dates (O2):** unit tests on the real calendar and a test break. Target: 100%. Evidence: test log.
- **Setup time (O3):** 5-8 students enter five syllabi by hand and in the system. Target: at most 10 minutes and faster than by hand. Evidence: time sheet.
- **Reminders (O3):** integration test. Target: sent within 5 minutes of the planned time. Evidence: test log.
- **Official data (O4):** attempts to change it from a student account. Target: all rejected. Evidence: test log.
- **Chat (O5):** 50 questions on university documents. Target: at least 80% correct citations. Evidence: question list.
- **Task success:** the same 5-8 students. Target: at least 80% finish without help. Evidence: observation notes.

Baseline 1 is the same AI model with the prompt "List all deadlines, exams and weights in this syllabus". Baseline 2 is the Chrono date parser [2], compared on deadlines only. A deadline counts as correct if both the task and its week or date match, a weight if the points and the attestation match.

To avoid leakage, answers are marked before any method is run, and results for the five syllabi used during development are reported separately from new files. Half of the students start by hand and half with the system. Source, date and permission are recorded for every file.

# 5. Architecture and Design

## 5.1 System Context

![System context (C4 level 1). Dashed blocks are external systems](diagrams/03-c4-context.png)

The views use the C4 model [7]. The AI provider receives only the text of the pages. Moodle import belongs to B-20 and is not part of the MVP.

## 5.2 Containers, Components and Deployment

![Containers and components (C4 levels 2 and 3)](diagrams/04-c4-container.png)

The system is a modular monolith [9]: one server process and one database on one host. Extraction has a fixed output (title, points, weeks, quote, page), so the current rule-based version can be replaced by the AI version without changes in the other parts. Dates have no access to the database, network or AI (NFR-08).

**Security decisions.** The browser never contacts the AI provider, so the key stays on the server (SEC-09). File type and size are checked before saving, SQL queries are parameterised, text from a file is shown only as text (SEC-05). Until sign-in is ready (B-02), the server accepts connections only from the same computer.

## 5.3 Data Design

![Data model. Dashed tables are planned](diagrams/05-data-model.png)

Weeks and exact dates are stored separately from items, because one item can have a submission and a defence. The quote belongs to the original text and has no editing function (BR-08).

## 5.4 Interfaces

![Upload and review of a syllabus](diagrams/06-sequence.png)

- `POST /api/syllabi`: file, course, trimester. Returns 202 and an ID, or 400, 413, 415 with a reason.
- `GET /api/syllabi/id`: reading status, page progress, drafts with date ranges.
- `PATCH /api/items/id`: title, points, week, exact date, status.
- `DELETE /api/items/id`: removes an item.
- `GET /api/calendar`: confirmed items with dates and a separate list without dates.

## 5.5 ADR-001: Reading Scanned Syllabi

**Issue.** All sample syllabi are scans, so text must be obtained before extraction. Requirements: FR-05, FR-07, NFR-03, SEC-06.

**Criteria.** At least 95% of weeks and points correct, position of each word for the quote, data leaving the server, cost of repeated runs.

**Alternatives.**

- Local OCR with Tesseract: free, gives word positions, files stay on the server. Sensitive to scan quality [8].
- Page images to the AI model: one step instead of two, but every run is paid, whole pages leave the server and word positions are not guaranteed.
- Cloud OCR service: made for tables, but adds one more paid external service.

**Decision.** Local OCR, with the page straightened and table lines erased. It reached 97.8% in the proof of concept.

**Trade-offs and consequences.** The server needs more processor time, about 3 seconds per page, so reading runs in the background with progress on screen. The AI model receives text only. Page images remain the backup (section 4.2). They were not measured, so the comparison with them relies on properties and not on accuracy.

## 5.6 ADR-002: Storing Weeks Instead of Calculated Dates

**Issue.** An estimated date depends on the academic calendar, which can be corrected during the trimester. Requirements: FR-09, FR-15, FR-30, BR-04.

**Criteria.** No outdated dates after a correction, exact dates untouched, simple testing, speed.

**Alternatives.**

- Save the calculated range with each item: fast reading, but every correction needs an update of all items, and a missed one leaves a wrong date.
- Save the range and the week and update by a background job: the same data in two places and one more process.
- Save only the week and calculate the range when it is read.

**Decision.** The third option. Only the week and the exact date set by the student are stored.

**Trade-offs and consequences.** The range is calculated on every request, which is cheap for about 100 items. A calendar correction reaches all students at once without recalculation, which cut B-14 from 3 hours to 1. The previous range is not in the database, so the history (FR-14) has to save it when an exact date is set.

## 5.7 Standards and National Requirements

**ISO/IEC/IEEE 29148:2018 [3].** The guidance on characteristics of a requirement was applied to three requirements:

- FR-05, verifiable: "reads scans" is measured by 95% of weeks and points on five files.
- FR-09, unambiguous: BR-01 to BR-03 define a week, a break and a range with example dates.
- SEC-03, singular and traceable: one rule, linked to B-02 and AT-03.

**ISO/IEC/IEEE 42010:2022 [4].** Each view answers the concerns of particular stakeholders:

- Context (Figure 4): students and the instructor; what is inside the system and what data goes out.
- Containers (Figure 5): developer and administrator; deployment, security, replaceable parts.
- Data model (Figure 6): developer; quotes, dates, deletion.
- Sequence (Figure 7): developer and tester; order of calls and errors.

The rationale for decisions is recorded in the ADRs. Conformity with either standard is not claimed.

**National requirements.** The list is preliminary and has to be agreed with the supervisor.

- Law of the Republic of Kazakhstan No. 94-V on personal data and their protection [5]. Relevant because the system stores emails, and syllabi contain names of instructors. Covered by the notice and consent before upload (SEC-06), minimum data (SEC-07) and deletion (SEC-08). The location of the hosting has to be checked against this law before deployment (B-16).
- Law No. 230-VIII on artificial intelligence, in force since January 2026 [6]. Relevant because tasks will be found by an AI model. Covered by the notice about AI (SEC-06) and the review by the student (FR-11).

# 6. Proof of Concept

**Question.** Can a free local OCR read weeks and points from the tables of real scanned syllabi? This was risk R-01, rated 15 before the test.

**Success criterion,** fixed in FR-05 before the test: at least 95% of weeks and points are correct.

**Data.** 11 pages of five syllabi with 89 values: 44 points, 20 weeks in grading tables and 25 weeks in deadline lists. Correct answers were marked by hand before the first run.

**Setup and method.** Node.js 24, pdf.js, Tesseract.js 7 with the English model, a laptop with 8 GB of memory. Each page was turned into an image, recognised, and the values were compared with the answers automatically. Five settings were compared.

![Correct values out of 89 by setting](diagrams/07-poc-results.png)

**Findings.** In the first run the best setting gave 88.8%, below the criterion. The cause was table borders: they were read as letters and hid the numbers next to them. Erasing long straight lines before recognition raised the result to 87 of 89 values, or 97.8%. The two remaining values were missed, not replaced by wrong ones.

When whole files were processed, extraction made two errors: one week was taken from the next row, and one description was taken for a task. Both were fixed and covered by tests. A 19-page syllabus took 41 seconds, within the 60-second limit (NFR-03).

**Limitations.** The settings were chosen on the same five files, so accuracy on new syllabi may be lower. It will be measured in the evaluation. Only English text was tested. Titles were not scored.

**Design decision.** Local OCR is accepted (ADR-001). Rules are enough for similar tables but fragile, so the AI version of extraction remains the main task of Week 5.

**Reproduction.** Real syllabi are not published, because they contain names and signatures. The repository has a made-up scan with the same kind of tables:

- `npm ci` installs the project;
- `npm run poc -- --demo` repeats the measurement on the made-up scan (15 of 15 values);
- `npm test` runs 17 automated tests, all of which pass.

# 7. Initial Implementation

The path from upload to calendar works: the student uploads a PDF, sees the progress, checks drafts with quotes, and confirmed tasks appear in the calendar. Figures 9 and 10 show the made-up syllabus.

![Review of the tasks found in a scan](diagrams/shot-review.png)

![Calendar with estimated dates](diagrams/shot-calendar.png)

**Done:** reading of scans and text PDF files, rule-based extraction, submission and defence dates, date calculation, review, calendar, PostgreSQL schema.

**Tests:** AT-06, AT-07, AT-09 and AT-13 are automated; AT-04, AT-05, AT-08, AT-11, AT-12, AT-14 and AT-16 are automated in part. AT-09 runs on the made-up scan, the five real files are covered by the proof of concept.

**Left for the Midterm:** AI extraction, DOCX files, the AI notice, a check of the calendar with five courses, and automatic tests on every push. Sign-in, editing history, reminders and deployment follow later.

# 8. Project Plan

## 8.1 Schedule and Milestones

![Schedule for Weeks 5-10. Arrows show dependencies](diagrams/09-plan.png)

The course gives about 150 hours for 10 weeks, or 15 hours per week. The remaining Must features take 63 hours, evaluation 20 and reports 10, 93 hours in total or 15.5 per week. The load is 16-18 hours in Weeks 5-8, 15 in Week 9 and 8 in Week 10, which leaves some reserve at the end.

**Now:** the Core scenario and the other Must features. **Deferred:** the chat with documents (B-19, 16 hours) starts only if Weeks 5-8 go as planned; Moodle import, course card, week view and grade calculator (B-20, 19 hours) remain in the backlog. The MVP from PA1 is not reduced.

Estimates were made by splitting each item into code, tests and fixes. The least certain one is AI extraction (B-07), because the model has not been tested yet.

## 8.2 Resources and Costs

- One developer, one laptop. Labour is counted in hours and not in money.
- OCR, database, libraries, GitHub: $0.
- AI model: limit of $10. For 15 syllabi with 10 runs each this allows up to $0.066 per run. The real price will be measured in Week 5.
- Hosting: $0 on a free plan, up to $10 for two months if it is not enough.
- Maximum budget: $20.

## 8.3 Sprint Plan for Week 5 (4-9 January 2027)

Goal: a student uploads a syllabus and gets a checked calendar, with extraction by the AI model. Responsible for all tasks: the author.

Table: Sprint tasks

| Item | Task | Acceptance criteria | Hours |
|---|---|---|---|
| B-07 | AI extraction with the same output as the rules | Tasks of the five syllabi are found, results compared with the rules (AT-10, first check) | 7 |
| B-07 | Quote check, hidden instructions | A changed quote is marked, a command in the file has no effect (AT-11, AT-19) | 3 |
| B-05 | DOCX files, AI notice | Both formats accepted, no upload without consent (AT-08) | 2 |
| B-09 | Review screen: mark unverified quotes | The mark is visible before confirmation (AT-14) | 1 |
| B-10 | Calendar with five courses, phone width | Each task shown once, works at 375 px (AT-14) | 2 |
| B-01 | Automatic tests on every push | A failed test is visible in GitHub | 1 |

Total: 16 hours. Order: B-01, B-05, B-07, B-09, B-10. If the AI model is not ready by 6 January, the Midterm uses the rule-based version, which already works. 7 January is a public holiday.

# 9. Individual Contribution

The project is individual. Sabira Kurbankhozha is responsible for the requirements, architecture, code, tests, estimates and this report.

# 10. AI Use Statement

Claude (Anthropic) was used to draft and edit the requirements, code, tests, diagrams and text of this report. Key prompts and affected parts are listed in `docs/ai-log.md` in the repository.

# References

[1] Kurbankhozha, S. (2026). Student Compass: Assignment 1 report. Astana IT University.

[2] wanasit. (n.d.). Chrono: A natural language date parser in Javascript [Computer software]. https://github.com/wanasit/chrono

[3] ISO/IEC/IEEE 29148:2018. Systems and software engineering. Life cycle processes. Requirements engineering. https://www.iso.org/standard/72089.html

[4] ISO/IEC/IEEE 42010:2022. Software, systems and enterprise. Architecture description. https://www.iso.org/standard/74393.html

[5] Republic of Kazakhstan. (2013). On personal data and their protection (Law No. 94-V). https://adilet.zan.kz/eng/docs/Z1300000094

[6] Republic of Kazakhstan. (2025). On artificial intelligence (Law No. 230-VIII). https://adilet.zan.kz/eng/docs/Z2500000230

[7] Brown, S. (n.d.). The C4 model for visualising software architecture. https://c4model.com

[8] Tesseract OCR. (n.d.). Improving the quality of the output. https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html

[9] Richards, M., & Ford, N. (2020). Fundamentals of software architecture: An engineering approach. O'Reilly Media.

# Appendix A. Acceptance Tests

The table links requirements to design components and tests. Backlog items are linked to the same tests in Table 4.

Table: Requirements, components and acceptance tests

| ID | Requirements | Component | Situation and input | Expected result |
|---|---|---|---|---|
| AT-01 | FR-01, SEC-01, SEC-02 | API, users | Sign up, sign in, sign out: new email, then the same email again | The first account works, the repeat is rejected, no plain password is stored, the cookie has all three attributes |
| AT-02 | FR-02, SEC-04 | API, users | A student tries to act as an administrator: sign-up with an administrator role; requests to change a calendar or an official document | The account is a student, all changes are rejected |
| AT-03 | SEC-03 | API, users | A student opens another student's data: IDs of another student's course, file and item | Every request is rejected |
| AT-04 | FR-29, FR-03, BR-07 | API, calendars | Calendar entry and selection: Sample calendar; third year, fall 2026 | Dates match the calendar, the student cannot edit them |
| AT-05 | FR-30 | Dates, API | Calendar correction: the first teaching day is moved by one week | Estimated dates move, exact dates stay, a notice is shown |
| AT-06 | FR-09, BR-01, BR-02, BR-03, BR-11 | Dates | Date conversion: Week 2, Weeks 3-4, midterm, final exam, a test break, winter Week 4 | Dates equal the examples in the SRS |
| AT-07 | FR-10 | Dates | No usable date: "Final week", "three days before the exam", Week 12 | The items stay undated |
| AT-08 | FR-04, SEC-06 | API, syllabi | Upload: PDF, DOCX, an 11 MB file, a PNG file | The first two are accepted after the notice, the others are rejected with a reason |
| AT-09 | FR-05, FR-26 | Reading | Scan reading: five sample syllabi and a file with a blank page | At least 95% of weeks and points are correct, the blank page is reported |
| AT-10 | FR-06, BR-09 | Extraction | Extraction accuracy: 10-15 annotated syllabi | F1 is at least 0.90 and above both baselines, no duplicate items |
| AT-11 | FR-07 | Extraction, items | Quote check: one real and one changed quote | The changed quote is marked "source not verified" |
| AT-12 | FR-08 | API, Extraction | AI provider is not available: the provider is switched off, then on | The file is kept, manual entry and retry work |
| AT-13 | FR-27 | Extraction, deadlines | Two deadlines: "Submission week 2, defence week 3" | Two separate date ranges are saved |
| AT-14 | FR-11, FR-16, BR-12 | Web, API, items | Review and calendar: draft items from five courses, one calculated midterm score | Only confirmed dated items are shown, each once; the calculated score is not shown |
| AT-15 | FR-12, FR-13, FR-14, BR-08 | API, items, changes | Editing: change a title, add an item, delete an item | The history has old and new values, the source quote is unchanged |
| AT-16 | FR-15, BR-04, BR-06 | API, deadlines | Exact date: 18 Sep without a time | The calendar shows 18 Sep 23:59 instead of the range |
| AT-17 | FR-17, NFR-06, BR-05 | Reminders | Reminders: Deadline 18 Sep 18:00, one server restart | One email on 15 Sep and one on 17 Sep, each within 5 minutes of 18:00 |
| AT-18 | FR-18 | API | Export: one exact and one estimated item | Google Calendar imports both correctly |
| AT-19 | SEC-05 | Extraction | Hidden instructions: a syllabus with a command to the AI model | The command has no effect |
| AT-20 | SEC-07, SEC-08, SEC-09 | Database, API | Privacy check: database review, account deletion, secret scan | No extra personal fields, no data left, no keys found |
| AT-21 | NFR-03, NFR-04, NFR-05 | Reading, API, Web | Speed and screens: ten syllabi, 100 items, widths 375 and 1280 px | The limits in the SRS are met |
| AT-22 | NFR-07, NFR-08 | Docker, Dates | Clean start: a clean machine with Docker | The app and tests start; date tests run without the database or network |
| AT-23 | NFR-01, NFR-02 | Web | Test with students: 5-8 students, five syllabi each | At most 10 minutes and faster than by hand; at least 80% finish without help |
| AT-24 | FR-19, FR-20, FR-21 | Chat (later) | Chat: 50 questions with an answer, 10 without, one replaced document | At least 80% correct citations, at least 9 "not found" answers, only the new version is cited |
| AT-25 | FR-22 | Moodle import (later) | Moodle import: a test calendar link | Dates change only after confirmation |
| AT-26 | FR-23, FR-24, FR-25, FR-28, BR-10 | Course card (later) | Course card, week view, calculator, contradictions: 40 points of 100 at 30%; scores 80 and 70, target 75; two late submission rules | 12%; 75 on the final; weekly totals match a manual count; both rules are shown |

# Appendix B. Sample Documents

Five syllabi: Capstone Project (14 pages), Entrepreneurship (9), Introduction to Cybersecurity (10), Software Architecture (19), Software Quality Assurance and Testing (18). All use the formula 0.3 x first attestation + 0.3 x second attestation + 0.4 x final exam.

Academic calendar 2026-2027, third year:

- Fall: teaching 7 September - 14 November, control weeks 5-10 October and 9-14 November, exams 16-28 November.
- Winter: teaching 7 December - 13 February, control weeks 4-9 January and 8-13 February, exams 15-27 February.
