import React from 'react';

export default function Sanctuary({ step, birthStage, enteringLight }) {
  const arrived = step === 5;
  const distance = step === -1 ? 0 : step === 0 ? birthStage + 1 : step + 3;
  const depth = enteringLight || arrived ? 840 : distance * 66 - 180;

  return (
    <>
      <div className={`sky ${arrived ? 'sky-result' : ''}`} aria-hidden="true"
        style={{ '--depth': `${depth}px`, '--radiance': .2 + distance * .075 }}>
        <div className="cloud-sky" />
        <div className="sky-color" />
        <div className="horizon" />
        <div className="perspective">
          <div className="approach">
            <div className="architecture">
              {[0, 1, 2].map(index => (
                <div className="gold-arch" key={index} style={{ transform: `translateZ(${-index * 150}px)` }}>
                  <div className="keystone" />
                  {index === 0 && <><i className="gate-wing" /><i className="gate-wing gate-right" /></>}
                </div>
              ))}
              <div className="gate-light" />
              <div className="steps">
                {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ flexGrow: i + 2, width: `${22 + i * 7}%` }} />)}
              </div>
            </div>
          </div>
        </div>
        <div className="cloud-bank" />
        <div className="stars">{Array.from({ length: 46 }, (_, i) =>
          <i key={i} style={{ left: `${(i * 37.61) % 100}%`, top: `${(i * 23.83) % 94}%`, animationDelay: `${-i * .73}s` }} />)}</div>
      </div>
      {(enteringLight || arrived) &&
        <div className={`passage-light ${arrived ? 'has-arrived' : ''}`} aria-hidden="true" />}
    </>
  );
}
