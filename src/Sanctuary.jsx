import React from 'react';

export default function Sanctuary({ step }) {
  return (
    <div className={`sky ${step === 5 ? 'sky-result' : ''}`} aria-hidden="true">
      <div className="sky-color" style={{ opacity: (step + 1) / 12 }} />
      <div className="horizon" />
      <div className="perspective">
        <div className="approach" style={{ transform: `translateZ(${step * 32}px)` }}>
          <div className="architecture">
            {[0, 1, 2].map(index => (
              <div className="gold-arch" key={index} style={{ transform: `translateZ(${-index * 150}px)` }}>
                <div className="keystone" />
              </div>
            ))}
            <div className="steps">
              {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ width: `${37 + i * 7}%`, height: i + 2 }} />)}
            </div>
          </div>
        </div>
      </div>
      <div className="stars">{Array.from({ length: 46 }, (_, i) =>
        <i key={i} style={{ left: `${(i * 37.61) % 100}%`, top: `${(i * 23.83) % 94}%`, animationDelay: `${-i * .73}s` }} />)}</div>
    </div>
  );
}
