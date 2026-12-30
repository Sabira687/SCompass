-- Dates are not stored for weeks: the week is stored and the range is
-- calculated when an item is read (docs/adr/0002).
CREATE TABLE IF NOT EXISTS calendars (
  id serial PRIMARY KEY,
  study_year int NOT NULL,
  trimester text NOT NULL,
  start date NOT NULL,
  weeks int NOT NULL,
  control_weeks int[] NOT NULL,
  exam_start date NOT NULL,
  exam_end date NOT NULL,
  breaks jsonb NOT NULL DEFAULT '[]',
  UNIQUE (study_year, trimester, start)
);
CREATE TABLE IF NOT EXISTS courses (
  id serial PRIMARY KEY,
  name text NOT NULL,
  calendar_id int REFERENCES calendars(id)
);
CREATE TABLE IF NOT EXISTS syllabi (
  id serial PRIMARY KEY,
  course_id int NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  content bytea NOT NULL,
  status text NOT NULL DEFAULT 'reading' CHECK (status IN ('reading', 'ready', 'failed')),
  pages int NOT NULL DEFAULT 0,
  pages_done int NOT NULL DEFAULT 0,
  unread_pages int[] NOT NULL DEFAULT '{}',
  error text
);
CREATE TABLE IF NOT EXISTS items (
  id serial PRIMARY KEY,
  course_id int NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  syllabus_id int REFERENCES syllabi(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text NOT NULL,
  points int,
  attestation int,
  calculated boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed')),
  quote text NOT NULL,
  page int
);
CREATE TABLE IF NOT EXISTS deadlines (
  id serial PRIMARY KEY,
  item_id int NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('submission', 'defence')),
  week int,
  exact_at timestamptz,
  quote text,
  page int,
  UNIQUE (item_id, kind)
);
