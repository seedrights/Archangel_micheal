import React, { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

export default function CheckoutForm({ plan, nameRef, onBack }) {
  const attempt = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedPlan, setSavedPlan] = useState(null);
  const checkoutLink = useRef(null);

  useEffect(() => {
    if (savedPlan) checkoutLink.current?.click();
  }, [savedPlan]);

  async function submit(event) {
    event.preventDefault();
    if (busy || savedPlan) return;
    setError('');
    if (!supabase) {
      setError('Checkout is temporarily unavailable. Please try again later.');
      return;
    }

    const form = new FormData(event.currentTarget);
    const name = form.get('name').trim();
    const email = form.get('email').trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter your name and a valid email address.');
      return;
    }

    const details = JSON.stringify([name, email, plan.code]);
    if (attempt.current?.details !== details) {
      attempt.current = { details, id: crypto.randomUUID() };
    }
    const requestId = attempt.current.id;
    setBusy(true);
    try {
      const { error: requestError } = await supabase.rpc('submit_protection_request', {
        request_id: requestId,
        customer_name: name,
        customer_email: email,
        selected_plan: plan.code,
      });
      if (requestError) throw requestError;
      setSavedPlan(plan);
    } catch {
      setError('We couldn’t save your request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (savedPlan) {
    return (
      <a className="primary claim checkout-link" ref={checkoutLink} href={savedPlan.checkoutUrl}
        rel="noreferrer" referrerPolicy="no-referrer">
        Open checkout <span aria-hidden="true">→</span>
      </a>
    );
  }

  return (
    <form className="checkout-form" onSubmit={submit} aria-busy={busy}>
      <h3>Your checkout details</h3>
      <p>{plan.name} · <strong>{plan.price} per {plan.period}</strong></p>
      <label>
        Full name
        <input ref={nameRef} name="name" autoComplete="name" maxLength={100} required disabled={busy} />
      </label>
      <label>
        Email address
        <input name="email" type="email" autoComplete="email" maxLength={254} required disabled={busy} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="primary claim checkout-link" disabled={busy}>
        {busy ? 'Saving your request…' : 'Continue to checkout'}
      </button>
      <button type="button" className="checkout-back" onClick={onBack} disabled={busy}>Back to plans</button>
    </form>
  );
}
