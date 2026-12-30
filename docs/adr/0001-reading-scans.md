# ADR-001: Reading Scanned Syllabi

**Issue.** All sample syllabi are scans, so text must be obtained before extraction. Requirements: FR-05, FR-07, NFR-03, SEC-06.

**Criteria.** At least 95% of weeks and points correct, position of each word for the quote, data leaving the server, cost of repeated runs.

**Alternatives.**

- Local OCR with Tesseract: free, gives word positions, files stay on the server. Sensitive to scan quality [8].
- Page images to the AI model: one step instead of two, but every run is paid, whole pages leave the server and word positions are not guaranteed.
- Cloud OCR service: made for tables, but adds one more paid external service.

**Decision.** Local OCR, with the page straightened and table lines erased. It reached 97.8% in the proof of concept.

**Trade-offs and consequences.** The server needs more processor time, about 3 seconds per page, so reading runs in the background with progress on screen. The AI model receives text only. Page images remain the backup (section 4.2). They were not measured, so the comparison with them relies on properties and not on accuracy.
