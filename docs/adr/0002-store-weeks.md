# ADR-002: Storing Weeks Instead of Calculated Dates

**Issue.** An estimated date depends on the academic calendar, which can be corrected during the trimester. Requirements: FR-09, FR-15, FR-30, BR-04.

**Criteria.** No outdated dates after a correction, exact dates untouched, simple testing, speed.

**Alternatives.**

- Save the calculated range with each item: fast reading, but every correction needs an update of all items, and a missed one leaves a wrong date.
- Save the range and the week and update by a background job: the same data in two places and one more process.
- Save only the week and calculate the range when it is read.

**Decision.** The third option. Only the week and the exact date set by the student are stored.

**Trade-offs and consequences.** The range is calculated on every request, which is cheap for about 100 items. A calendar correction reaches all students at once without recalculation, which cut B-14 from 3 hours to 1. The previous range is not in the database, so the history (FR-14) has to save it when an exact date is set.
