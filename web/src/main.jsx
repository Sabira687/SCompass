import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import './style.css';

async function api(url, options) {
  const res = await fetch(url, options);
  if (res.status === 204) return null;
  const body = await res.json();
  if (!res.ok) throw new Error(body.error);
  return body;
}
const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const short = (s) => new Date(`${s}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const nextDay = (s) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

function Upload({ onUploaded }) {
  const [calendars, setCalendars] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/calendars').then(setCalendars).catch((e) => setError(e.message)); }, []);
  async function submit(e) {
    e.preventDefault();
    setError('');
    try { onUploaded((await api('/api/syllabi', { method: 'POST', body: new FormData(e.target) })).id); } catch (err) { setError(err.message); }
  }
  return (
    <form onSubmit={submit}>
      <h2>Add a syllabus</h2>
      <label>Course <input name="course" required /></label>
      <label>Year and trimester
        <select name="calendarId">{calendars.map((c) => <option key={c.id} value={c.id}>Year {c.study_year}, {c.trimester}, from {short(c.start)}</option>)}</select>
      </label>
      <label>Syllabus (PDF, up to 10 MB) <input type="file" name="file" accept="application/pdf" required /></label>
      <button>Upload</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

function Item({ item, onChange }) {
  const [error, setError] = useState('');
  const main = item.deadlines.find((d) => d.kind === 'submission');
  const save = async (change) => { try { setError(''); await api(`/api/items/${item.id}`, json('PATCH', change)); onChange(); } catch (e) { setError(e.message); } };
  const remove = async () => { await api(`/api/items/${item.id}`, { method: 'DELETE' }); onChange(); };
  const number = (v) => (v === '' ? null : Number(v));
  return (
    <li className={item.status}>
      <div className="fields">
        <input aria-label="Title" className="title" defaultValue={item.title} onBlur={(e) => e.target.value !== item.title && save({ title: e.target.value })} />
        <label>Points <input type="number" defaultValue={item.points ?? ''} onBlur={(e) => number(e.target.value) !== item.points && save({ points: number(e.target.value) })} /></label>
        <label>Week <input type="number" defaultValue={main?.week ?? ''} onBlur={(e) => number(e.target.value) !== (main?.week ?? null) && save({ week: number(e.target.value) })} /></label>
      </div>
      <p>{item.deadlines.map((d) => <span key={d.kind} className="when">{d.kind}: {d.estimated ? `${short(d.estimated.start)} - ${short(d.estimated.end)}` : 'no date yet'}</span>)}
        {item.calculated && <span className="when">average of other tasks, not shown in the calendar</span>}</p>
      <blockquote>Page {item.page}: {item.quote}{main?.quote && <><br />Page {main.page}: {main.quote}</>}</blockquote>
      <button onClick={() => save({ status: item.status === 'draft' ? 'confirmed' : 'draft' })}>{item.status === 'draft' ? 'Confirm' : 'Back to draft'}</button>
      <button className="plain" onClick={remove}>Delete</button>
      {error && <p className="error" role="alert">{error}</p>}
    </li>
  );
}

function Review({ id, onDone }) {
  const [data, setData] = useState(null);
  const load = useCallback(() => api(`/api/syllabi/${id}`).then(setData), [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (data?.status !== 'reading') return;
    const t = setTimeout(load, 1000);
    return () => clearTimeout(t);
  }, [data, load]);
  if (!data) return null;
  if (data.status === 'reading') return <p role="status">Reading {data.file_name}: page {data.pages_done} of {data.pages || '...'}</p>;
  if (data.status === 'failed') return <p className="error">{data.error}</p>;
  return (
    <section>
      <h2>Check what was found</h2>
      <p>Compare each item with its source, then confirm it. <a href={`/api/syllabi/${id}/file`} target="_blank" rel="noreferrer">Open the syllabus</a></p>
      {data.unread_pages.length > 0 && <p className="error">Pages without text: {data.unread_pages.join(', ')}</p>}
      {data.items.length === 0 && <p>No graded tasks were found.</p>}
      <ul className="items">{data.items.map((i) => <Item key={i.id} item={i} onChange={load} />)}</ul>
      <button onClick={onDone}>Go to the calendar</button>
    </section>
  );
}

function Calendar() {
  const [data, setData] = useState(null);
  useEffect(() => { api('/api/calendar').then(setData); }, []);
  if (!data) return null;
  const events = data.events.map((e) => ({
    title: `${e.exact ? '' : '~ '}${e.course}: ${e.title}${e.kind === 'defence' ? ' (defence)' : ''}`,
    start: e.start, end: e.exact ? undefined : nextDay(e.end), allDay: !e.exact, className: e.exact ? 'exact' : 'estimated',
  }));
  const first = data.events.map((e) => e.start).sort()[0];
  return (
    <section>
      <h2>Calendar</h2>
      <p>"~" and a dashed border mean estimated dates, a filled block is an exact date.</p>
      <FullCalendar plugins={[dayGridPlugin]} initialView="dayGridMonth" initialDate={first} firstDay={1} events={events} height="auto" />
      {data.undated.length > 0 && <><h3>No date yet</h3><ul>{data.undated.map((i) => <li key={i.id}>{i.course}: {i.title}</li>)}</ul></>}
    </section>
  );
}

function App() {
  const [view, setView] = useState('upload');
  const [id, setId] = useState(null);
  return (
    <main>
      <header><h1>Student Compass</h1><nav>
        <button className="plain" onClick={() => setView('upload')}>Add a syllabus</button>
        <button className="plain" onClick={() => setView('calendar')}>Calendar</button>
      </nav></header>
      {view === 'upload' && <Upload onUploaded={(n) => { setId(n); setView('review'); }} />}
      {view === 'review' && <Review id={id} onDone={() => setView('calendar')} />}
      {view === 'calendar' && <Calendar />}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
