import React, { useEffect, useRef, useState } from 'react';
import { protectionPlans } from './plans.js';
import CheckoutForm from './CheckoutForm.jsx';

export default function Result({ heading, sign, reset, reflection, prayer }) {
  const [showPlans, setShowPlans] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showContact, setShowContact] = useState(false);
  const [regionStatus, setRegionStatus] = useState('idle');
  const [regionRetry, setRegionRetry] = useState(0);
  const contactName = useRef(null);

  useEffect(() => {
    if (showContact) contactName.current?.focus();
  }, [showContact]);

  useEffect(() => {
    if (!selectedPlan || !showPlans) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      setRegionStatus('error');
      controller.abort();
    }, 8000);
    setRegionStatus('checking');

    async function checkRegion() {
      try {
        const response = await fetch('https://ipwho.is/?fields=success,country_code', {
          signal: controller.signal,
          referrerPolicy: 'no-referrer',
        });
        if (!response.ok) throw new Error('Location lookup failed');
        const location = await response.json();
        if (location.success !== true || !/^[A-Z]{2}$/.test(location.country_code)) {
          throw new Error('Location unavailable');
        }
        setRegionStatus(location.country_code === 'IN' ? 'unavailable' : 'available');
      } catch {
        if (!controller.signal.aborted) setRegionStatus('error');
      } finally {
        clearTimeout(timeout);
      }
    }
    checkRegion();
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [selectedPlan, showPlans, regionRetry]);

  return (
    <main className="result">
      <div className="result-top">
        <h1 ref={heading} tabIndex={-1}>Dear soul, <em>you are held.</em></h1>
        <p>Take a quiet moment to receive these words.</p>
      </div>

      <section className="concern" aria-labelledby="concern-heading">
        <div className="gold-mark" aria-hidden="true">✦</div>
        <h2 id="concern-heading">With love and hope</h2>
        <p>Archangel Michael holds you in love. When life feels heavy, may prayer bring you comfort along the way.</p>
        <button
          type="button"
          className="primary claim"
          disabled={showContact}
          aria-expanded={showPlans}
          aria-controls="protection-plans"
          onClick={() => {
            setRegionStatus('idle');
            setShowPlans(open => !open);
            setShowContact(false);
          }}
        >
          Claim Protection From Archangel With Jesus
          <i className="disclosure-icon" aria-hidden="true" />
        </button>

        <div id="protection-plans" hidden={!showPlans}>
          {showContact ? (
            <CheckoutForm plan={selectedPlan} nameRef={contactName} onBack={() => setShowContact(false)} />
          ) : (
            <>
              <fieldset className="plans">
                <legend>Choose a protection plan</legend>
                <div className="plans-grid">
                  {protectionPlans.map(plan => (
                    <label className={`plan plan--${plan.code}`} key={plan.code}>
                      <input
                        type="radio"
                        name="protection-plan"
                        value={plan.code}
                        checked={selectedPlan === plan}
                        onChange={() => { setRegionStatus('checking'); setSelectedPlan(plan); }}
                        aria-label={`${plan.name}, ${plan.price} per ${plan.period}`}
                      />
                      <span className="plan-name">{plan.name}</span>
                      <span className="plan-price">
                        <strong>{plan.price}</strong>
                        <small>{plan.period === 'year' ? 'Billed annually' : 'Billed monthly'}</small>
                      </span>
                      <span className="plan-description">{plan.description}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {selectedPlan && regionStatus === 'checking' && <p className="region-message" role="status">Checking availability…</p>}
              {selectedPlan && regionStatus === 'unavailable' && <p className="region-message" role="status">Not available for your region.</p>}
              {selectedPlan && regionStatus === 'error' && <div className="region-message" role="alert">We couldn’t check availability. <button type="button" className="region-retry" onClick={() => setRegionRetry(value => value + 1)}>Try again</button></div>}
              {selectedPlan && regionStatus === 'available' && (
                <button type="button" className="primary claim checkout-link" onClick={() => setShowContact(true)}>
                  Continue to checkout <span aria-hidden="true">→</span>
                </button>
              )}
            </>
          )}
        </div>
      </section>

      <section className="horoscope" aria-labelledby="horoscope-heading">
        <div className="zodiac-icon" aria-hidden="true">{sign[1]}</div>
        <div>
          <h2 id="horoscope-heading">Your {sign[0]} horoscope</h2>
          <p className="date-range">{sign[2]}</p>
          <p>{sign[3]}</p>
        </div>
      </section>

      <details className="result-card">
        <summary>A message for you <i className="disclosure-icon" aria-hidden="true" /></summary>
        <div className="letter">
          <h2>May light find you <em>wherever you are.</em></h2>
          <div className="message">
            <p>Dear one, take a breath. You are seen, you are worthy, and you do not have to have everything figured out today.</p>
            <p>{reflection}</p>
            <p>May God surround you with grace, and may you feel the loving presence of Archangel Michael as you move forward.</p>
          </div>
          <div className="prayer">
            <h3>A prayer for you</h3>
            <p>May you be blessed with {prayer}. May God’s love comfort your heart and guide your way. Amen.</p>
          </div>
          <p className="signature">With light &amp; love, <em>Archangel Michael</em></p>
        </div>
      </details>
      <button type="button" className="restart" onClick={reset}>Begin again <span aria-hidden="true">↗</span></button>
    </main>
  );
}
