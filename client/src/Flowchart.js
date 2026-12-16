import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PHASES, PHASE_TITLES, rankSteps } from './analyze';

const SINGLE_COLUMN = 420;

function measureLinks(body, links, repeats) {
  if (body.clientWidth < SINGLE_COLUMN) return { paths: [], loop: '' };
  const frame = body.getBoundingClientRect();
  const boxes = new Map();
  body.querySelectorAll('[data-step]').forEach((card) => {
    const box = card.getBoundingClientRect();
    boxes.set(card.dataset.step, {
      left: box.left - frame.left,
      x: box.left - frame.left + box.width / 2,
      top: box.top - frame.top,
      middle: box.top - frame.top + box.height / 2,
      bottom: box.bottom - frame.top
    });
  });

  const paths = links
    .filter(([from, to]) => boxes.has(from) && boxes.has(to) && boxes.get(to).top > boxes.get(from).bottom)
    .map(([from, to]) => {
      const a = boxes.get(from);
      const b = boxes.get(to);
      const end = b.top - 4;
      const shift = b.x - a.x;
      if (Math.abs(shift) < 2) return { from, to, d: `M${a.x} ${a.bottom} V${end}` };
      const turn = end - 17;
      const radius = Math.min(8, Math.abs(shift) / 2);
      const side = Math.sign(shift) * radius;
      return {
        from,
        to,
        d: `M${a.x} ${a.bottom} V${turn - radius} Q${a.x} ${turn} ${a.x + side} ${turn} H${b.x - side} Q${b.x} ${turn} ${b.x} ${turn + radius} V${end}`
      };
    });

  // A line from the last step back to the first shows that this part repeats.
  let loop = '';
  const all = [...boxes.values()];
  if (repeats && all.length > 1) {
    const first = all[0];
    const last = all[all.length - 1];
    if (last.top > first.bottom) {
      const gutter = 8;
      loop = `M${last.left} ${last.middle} H${gutter + 10} Q${gutter} ${last.middle} ${gutter} ${last.middle - 10} V${first.middle + 10} Q${gutter} ${first.middle} ${gutter + 10} ${first.middle} H${first.left - 5}`;
    }
  }
  return { paths, loop };
}

function Phase({ phase, map, numbers, selectedId, onSelect }) {
  const bodyRef = useRef(null);
  const [drawing, setDrawing] = useState({ paths: [], loop: '' });
  const steps = useMemo(() => map.steps.filter((step) => step.phase === phase), [map.steps, phase]);
  const rows = useMemo(() => rankSteps(steps, map.links), [steps, map.links]);
  const repeats = phase === 'loop';

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return undefined;
    const draw = () => setDrawing(measureLinks(body, map.links, repeats));
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(body);
    return () => observer.disconnect();
  }, [rows, map.links, repeats]);

  if (!steps.length) return null;

  return (
    <section className={`phase phase-${phase}`}>
      <header className="phase-heading">
        <h2>{PHASE_TITLES[phase]}</h2>
        <p>{map.phases[phase]}</p>
      </header>
      <div className="phase-body" ref={bodyRef}>
        <svg className="phase-links" aria-hidden="true">
          <defs>
            {['', '-active'].map((suffix) => (
              <marker key={suffix} id={`arrow-${phase}${suffix}`} className={`arrow${suffix}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
                <path d="M3 1.5 L7 5 L3 8.5" />
              </marker>
            ))}
          </defs>
          {drawing.loop && <path className="loop-link" d={drawing.loop} markerEnd={`url(#arrow-${phase})`} />}
          {drawing.paths.map(({ from, to, d }) => {
            const active = selectedId === from || selectedId === to;
            return <path key={`${from}-${to}`} className={active ? 'is-active' : ''} d={d} markerEnd={`url(#arrow-${phase}${active ? '-active' : ''})`} />;
          })}
        </svg>
        {rows.map((row) => (
          <div className="phase-row" key={row[0].id}>
            {row.map((step) => {
              const target = step.affects && numbers.get(step.affects);
              return (
                <button
                  className={'step' + (selectedId === step.id ? ' is-selected' : '')}
                  key={step.id}
                  type="button"
                  data-step={step.id}
                  aria-pressed={selectedId === step.id}
                  onClick={() => onSelect(step.id)}
                >
                  <span className="step-number">{numbers.get(step.id)}</span>
                  <span className="step-text">
                    <strong>{step.title}</strong>
                    {target && <span>Changes step {target}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

function Flowchart({ map, selectedId, onSelect }) {
  const numbers = useMemo(() => new Map(map.steps.map((step, index) => [step.id, index + 1])), [map.steps]);
  return (
    <div className="flowchart">
      {PHASES.map((phase) => (
        <Phase key={phase} phase={phase} map={map} numbers={numbers} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}

export default Flowchart;
