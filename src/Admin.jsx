import React, { useEffect, useState } from 'react';
import { protectionPlans } from './plans.js';
import { supabase } from './supabase.js';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

function entryDay(entry) {
  return entry.paid_on ?? dateKey(new Date(entry.created_at));
}

async function loadEntries() {
  const entries = [];
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('protection_requests')
      .select('id,full_name,email,plan_code,amount_cents,billing_period,status,created_at,paid_on')
      .order('created_at', { ascending: false }).order('id')
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    entries.push(...data);
    if (data.length < pageSize) return entries;
  }
}

function Calendar({ month, chooseMonth, day, chooseDay, entries }) {
  const firstDay = month.getDay();
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = dateKey(new Date());
  const counts = new Map();
  for (const entry of entries) {
    const key = entryDay(entry);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  function changeMonth(amount) {
    chooseMonth(new Date(month.getFullYear(), month.getMonth() + amount, 1));
    chooseDay('');
  }

  return (
    <section className="admin-card" aria-label="Payment calendar">
      <p className="admin-kicker">YOUR CALENDAR</p><div className="admin-calendar-header">
        <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
        <h2 aria-live="polite">{monthFormat.format(month)}</h2>
        <button type="button" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
      </div>
      <div className="calendar-grid">
        {weekdays.map(weekday => <span className="calendar-weekday" key={weekday}>{weekday}</span>)}
        {Array.from({ length: firstDay }, (_, index) => <span key={`spacer-${index}`} />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const date = new Date(month.getFullYear(), month.getMonth(), index + 1);
          const key = dateKey(date);
          const count = counts.get(key) ?? 0;
          return (
            <button type="button" key={key} aria-current={key === today ? 'date' : undefined}
              aria-pressed={key === day} aria-label={`${dateFormat.format(date)}, ${count} requests`}
              onClick={() => chooseDay(key === day ? '' : key)}>
              {index + 1}
              {count > 0 && <span className="calendar-count" aria-hidden="true">{count}</span>}
            </button>
          );
        })}
      </div>
      <p className="admin-caption">Pending requests appear on the date received. Approved payments appear on the payment date.</p>
    </section>
  );
}

function Request({ entry, refresh }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const plan = protectionPlans.find(item => item.code === entry.plan_code);

  async function approve(event) {
    event.preventDefault();
    if (busy) return;
    const paidOn = new FormData(event.currentTarget).get('payment-date');
    setBusy(true);
    setError('');
    try {
      const { error: approvalError } = await supabase.rpc('approve_protection_request', {
        request_id: entry.id,
        payment_date: paidOn,
      });
      if (approvalError) throw approvalError;
      refresh();
    } catch (failure) {
      setError(failure.code === 'P0001'
        ? 'This request is no longer pending. Refresh the list.'
        : 'Couldn’t approve this request. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="admin-request">
      <div className="admin-request-title">
        <h3>{entry.full_name}</h3>
        <span className={`admin-status ${entry.status}`}>{entry.status}</span>
      </div>
      <p className="admin-email">{entry.email}</p>
      <p>{plan?.name ?? entry.plan_code} · {money.format(entry.amount_cents / 100)} / {entry.billing_period}</p>
      <p className="admin-caption">Received {dateFormat.format(new Date(entry.created_at))}</p>
      {entry.paid_on && <p>Payment date <time dateTime={entry.paid_on}>{dateFormat.format(new Date(`${entry.paid_on}T12:00:00`))}</time></p>}
      {entry.status === 'pending' && (
        <form className="approval-form" onSubmit={approve}>
          <label>Payment date<input type="date" name="payment-date" max={dateKey(new Date())} required disabled={busy} /></label>
          <button type="submit" disabled={busy}>{busy ? 'Approving…' : 'Approve payment'}</button>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      )}
    </article>
  );
}

export default function Admin() {
  const [session, setSession] = useState(undefined);
  const [access, setAccess] = useState('checking');
  const [entries, setEntries] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [version, setVersion] = useState(0);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [day, setDay] = useState('');
  const [pendingOnly, setPendingOnly] = useState(false);
  const adminId = session?.user.id;
  const refresh = () => setVersion(value => value + 1);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_, current) => setSession(current));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setEntries(null);
    setAccess('checking');
    setLoadError('');
    if (!adminId) return;

    let active = true;
    async function fetchEntries() {
      try {
        const { data, error } = await supabase.rpc('can_review_protection_requests');
        if (error) throw error;
        if (!active) return;
        if (!data) {
          setAccess('denied');
          return;
        }
        setAccess('granted');
        const requests = await loadEntries();
        if (active) setEntries(requests);
      } catch {
        if (active) setLoadError('Couldn’t load payment requests.');
      }
    }
    fetchEntries();
    return () => { active = false; };
  }, [adminId, version]);

  async function signIn(event) {
    event.preventDefault();
    setAuthError('');
    setSigningIn(true);
    const fields = new FormData(event.currentTarget);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: fields.get('email').trim(),
        password: fields.get('password'),
      });
      if (error) throw error;
    } catch {
      setAuthError('Couldn’t sign in. Check your email and password.');
    } finally {
      setSigningIn(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) setAuthError('Couldn’t sign out. Try again.');
  }

  if (!supabase) return <main className="admin-shell"><h1>Admin portal</h1><p>Admin sign-in is unavailable.</p></main>;

  const visible = (entries ?? []).filter(entry =>
    (pendingOnly ? entry.status === 'pending' : true)
    && (day ? entryDay(entry) === day : pendingOnly || entryDay(entry).startsWith(dateKey(month).slice(0, 7)))
  );
  visible.sort((a, b) => entryDay(b).localeCompare(entryDay(a)) || b.created_at.localeCompare(a.created_at));

  return (
    <main className={`admin-shell ${session === null ? 'admin-shell-login' : ''}`}>
      <div className="admin-brand"><span aria-hidden="true">✥</span> Archangel Michael</div>
      <div className="admin-top">
        <div><p className="admin-kicker">YOUR PRIVATE SPACE</p><h1>Admin portal</h1><p className="admin-subtitle">A clear view of your protection requests.</p></div>
        {session && <button type="button" onClick={signOut}>Sign out</button>}
      </div>
      {authError && <p className="form-error" role="alert">{authError}</p>}
      {session === undefined && <p role="status">Checking sign-in…</p>}
      {session === null && (
        <form className="admin-card admin-login" onSubmit={signIn}><div className="login-emblem" aria-hidden="true">✧</div><h2>Welcome back</h2><p>Sign in to manage your requests.</p>
          <label>Email<input type="email" name="email" autoComplete="username" required /></label>
          <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
          <button type="submit" disabled={signingIn}>{signingIn ? 'Signing in…' : 'Sign in'}</button>
        </form>
      )}
      {session && loadError && <p role="alert">{loadError} <button type="button" onClick={refresh}>Retry</button></p>}
      {session && !loadError && !entries && access !== 'denied' && <p role="status">Loading requests…</p>}
      {session && access === 'denied' && <p>This account doesn’t have admin portal access.</p>}
      {session && entries && (
        <div className="admin-layout">
          <Calendar month={month} chooseMonth={setMonth} day={day} chooseDay={setDay} entries={entries} />
          <section className="admin-card" aria-label="Payment requests">
            <p className="admin-kicker">PROTECTION REQUESTS</p><div className="admin-list-header">
              <h2>{day ? dateFormat.format(new Date(`${day}T12:00:00`)) : pendingOnly ? 'Pending requests' : 'Requests this month'}</h2>
              <button type="button" onClick={refresh}>Refresh</button>
            </div>
            {day && <button type="button" onClick={() => setDay('')}>Clear date</button>}
            <label className="admin-filter">
              <input type="checkbox" checked={pendingOnly} onChange={event => setPendingOnly(event.target.checked)} />
              Pending only
            </label>
            {visible.length === 0 && <p className="admin-caption">No requests to show.</p>}
            {visible.map(entry => <Request key={entry.id} entry={entry} refresh={refresh} />)}
          </section>
        </div>
      )}
    </main>
  );
}
