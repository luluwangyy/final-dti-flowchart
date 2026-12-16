// Turns JavaScript into a flowchart without AI: finds the top-level functions,
// follows their calls, and sorts them by when they run.

export const PHASES = ['start', 'loop', 'event'];

export const PHASE_TITLES = {
  start: 'Runs once',
  loop: 'Repeats',
  event: 'Runs when something happens'
};

const DEFAULT_PHASES = {
  start: 'This is the setup, before anything starts.',
  loop: 'The code keeps running this part, which is what makes things move.',
  event: 'Nothing here runs until something sets it off, like a click.'
};

const MAX_STEPS = 14;
const P5_EVENTS = /^(mouse(Pressed|Released|Moved|Dragged|Clicked|Wheel)|key(Pressed|Released|Typed)|touch(Started|Moved|Ended)|doubleClicked|windowResized)$/;

const humanize = (name) => {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_$]+/g, ' ')
    .trim()
    .toLowerCase();
  return words ? words[0].toUpperCase() + words.slice(1) : name;
};

// Blanks out strings and comments so braces and names inside them are ignored.
const maskCode = (code) =>
  code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g, (match) =>
    match.replace(/[^\n]/g, ' ')
  );

function findBlockEnd(lines, start) {
  let depth = 0;
  let opened = false;
  for (let line = start; line < lines.length; line += 1) {
    for (const character of lines[line]) {
      if (character === '{') {
        depth += 1;
        opened = true;
      } else if (character === '}') {
        depth -= 1;
      }
    }
    if (opened && depth <= 0) return line;
    if (!opened && /;\s*$/.test(lines[line])) return line;
  }
  return lines.length - 1;
}

function commentAbove(rawLines, start) {
  const match = start > 0 && rawLines[start - 1].match(/^\s*(?:\/\/|\*|\/\*+)\s*(.*?)\s*(?:\*\/)?\s*$/);
  return match && /[a-z]{3}/i.test(match[1]) ? match[1] : '';
}

function findBlocks(code) {
  const rawLines = code.split('\n');
  const lines = maskCode(code).split('\n');
  const blocks = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const named = line.match(/^\s*(?:export\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)/) ||
      line.match(/^\s*(?:export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[\w$]+\s*=>)/);
    const listener = !named && /addEventListener\s*\(/.test(line) && /=>|function/.test(line) &&
      rawLines[index].match(/addEventListener\s*\(\s*['"`]([\w-]+)/);
    if (!named && !listener) continue;

    const end = findBlockEnd(lines, index);
    blocks.push({
      name: named ? named[1] : '',
      title: named ? humanize(named[1]) : `On ${listener[1]}`,
      phase: listener ? 'event' : 'start',
      start: index,
      end,
      body: lines.slice(index, end + 1).join('\n'),
      comment: commentAbove(rawLines, index)
    });
    index = end;
  }

  return { blocks, lines, masked: lines.join('\n') };
}

const collect = (code, pattern) => new Set([...code.matchAll(pattern)].map((match) => match[1]));

function sortByPhase({ blocks, masked }) {
  const byName = new Map(blocks.filter((block) => block.name).map((block) => [block.name, block]));
  blocks.forEach((block) => {
    block.calls = [...byName.keys()].filter((name) =>
      name !== block.name && new RegExp(`(^|[^\\w$.])${name.replace(/\$/g, '\\$')}\\s*[(),]`).test(block.body)
    );
  });

  const spread = (roots, phase) => {
    const queue = [...roots].filter((name) => byName.has(name));
    const seen = new Set();
    while (queue.length) {
      const name = queue.shift();
      if (seen.has(name)) continue;
      seen.add(name);
      byName.get(name).phase = phase;
      queue.push(...byName.get(name).calls);
    }
  };

  const loops = collect(masked, /(?:requestAnimationFrame|setAnimationLoop|setInterval)\s*\(\s*([\w$]+)/g);
  if (byName.has('draw') && byName.has('setup')) loops.add('draw');
  const events = collect(masked, /addEventListener\s*\([^,]*,\s*([\w$]+)\s*[,)]/g);
  byName.forEach((block, name) => P5_EVENTS.test(name) && events.add(name));

  spread(loops, 'loop');
  events.forEach((name) => {
    if (byName.has(name) && !loops.has(name)) byName.get(name).phase = 'event';
  });
}

export function buildLocalMap(code) {
  if (!code.trim()) return null;
  const found = findBlocks(code);
  sortByPhase(found);
  const { blocks, lines } = found;

  const firstBlock = blocks.length ? blocks[0].start : lines.length;
  const leading = lines.slice(0, firstBlock).findIndex((line) => line.trim());
  const steps = [];
  if (leading >= 0) {
    let end = firstBlock;
    while (end > leading + 1 && !lines[end - 1].trim()) end -= 1;
    steps.push({
      id: 'setup',
      phase: 'start',
      lines: [leading + 1, end],
      title: blocks.length ? 'Set up values' : 'Run the script',
      what: blocks.length ? 'The rest of the code uses the values set here.' : 'There are no functions here, so the code just runs from top to bottom.'
    });
  }

  const titles = new Map(blocks.map((block) => [block.name, block.title]));
  blocks.slice(0, MAX_STEPS - steps.length).forEach((block, index) => {
    const uses = block.calls.map((name) => `“${titles.get(name)}”`);
    const usedBy = blocks.filter((other) => other.calls.includes(block.name)).map((other) => `“${other.title}”`);
    let what = block.phase === 'event' ? 'This only runs when the event happens.' : 'None of your other functions call this one.';
    if (usedBy.length) what = `This gets called by ${usedBy.slice(0, 3).join(', ')}.`;
    if (uses.length) what = `This calls ${uses.slice(0, 3).join(', ')}.`;
    steps.push({
      id: block.name || `block-${index}`,
      phase: block.phase,
      lines: [block.start + 1, block.end + 1],
      title: block.title,
      what: block.comment || what
    });
  });

  const ids = new Map(steps.map((step) => [step.id, step]));
  const links = [];
  blocks.forEach((block) => block.calls.forEach((name) => {
    const from = ids.get(block.name);
    const to = ids.get(name);
    if (from && to && from.phase === to.phase) links.push([from.id, to.id]);
  }));

  return finishMap('local', steps, links);
}

// The AI service answers in Mermaid syntax. Mermaid reads it; we draw it ourselves.
export async function buildMapFromMermaid(text, code) {
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
  const diagram = await mermaid.mermaidAPI.getDiagramFromText(cleanMermaid(text));
  const vertices = [...diagram.db.getVertices().values()];
  const edges = diagram.db.getEdges();
  const lineCount = code.split('\n').length;

  const found = findBlocks(code);
  sortByPhase(found);
  const phaseAt = (start, end) => {
    let best = { overlap: 0, phase: 'start' };
    found.blocks.forEach((block) => {
      const overlap = Math.min(end, block.end + 1) - Math.max(start, block.start + 1) + 1;
      if (overlap > best.overlap) best = { overlap, phase: block.phase };
    });
    return best.phase;
  };

  const steps = [];
  vertices.forEach((vertex) => {
    const label = String(vertex.text || '');
    const range = label.match(/#\s*(\d+)(?:\s*-\s*(\d+))?/);
    if (!range) return;
    const start = Math.min(Number(range[1]), lineCount);
    const end = Math.min(Math.max(Number(range[2] || range[1]), start), lineCount);
    steps.push({ id: vertex.id, phase: phaseAt(start, end), lines: [start, end], title: label.slice(0, range.index).trim() || 'Step' });
  });
  if (!steps.length) throw new Error('The diagram has no source lines.');

  const byId = new Map(steps.map((step) => [step.id, step]));
  const links = edges
    .filter((edge) => byId.has(edge.start) && byId.has(edge.end) && edge.start !== edge.end)
    .map((edge) => [edge.start, edge.end]);
  steps.forEach((step) => {
    const next = links.filter(([from]) => from === step.id).map(([, to]) => `“${byId.get(to).title}”`);
    step.what = next.length ? `Next comes ${next.slice(0, 3).join(', ')}.` : 'Nothing comes after this one.';
  });

  return finishMap('ai', steps, links.filter(([from, to]) => byId.get(from).phase === byId.get(to).phase));
}

function cleanMermaid(value = '') {
  const lines = value.replace(/`{3}(?:mermaid)?/gi, '').trim().split('\n');
  const start = lines.findIndex((line) => /^\s*(?:flowchart|graph)\s+(?:TD|TB|BT|RL|LR)\b/i.test(line));
  return lines
    .slice(Math.max(start, 0))
    .filter((line) => !/^\s*(?:click|style|classDef|class)\s+/i.test(line))
    .join('\n');
}

function finishMap(kind, steps, links) {
  const ordered = PHASES.flatMap((phase) => {
    const rows = rankSteps(steps.filter((step) => step.phase === phase), links);
    return rows.flat();
  });
  return { kind, phases: DEFAULT_PHASES, steps: ordered, links };
}

// Groups one phase into rows: each step sits below everything that leads to it,
// and a starting step sits directly above the first step it leads to.
export function rankSteps(steps, links) {
  const ids = new Set(steps.map((step) => step.id));
  const incoming = new Map(steps.map((step) => [step.id, []]));
  links.forEach(([from, to]) => ids.has(from) && ids.has(to) && incoming.get(to).push(from));

  const ranks = new Map();
  const rankOf = (id, path) => {
    if (ranks.has(id)) return ranks.get(id);
    const parents = incoming.get(id).filter((parent) => !path.has(parent));
    const rank = parents.length
      ? Math.max(...parents.map((parent) => rankOf(parent, new Set(path).add(id)))) + 1
      : 0;
    if (!path.size) ranks.set(id, rank);
    return rank;
  };

  steps.forEach((step) => rankOf(step.id, new Set()));
  steps.forEach(({ id }) => {
    if (incoming.get(id).length) return;
    const next = links.filter(([from, to]) => from === id && ids.has(to)).map(([, to]) => ranks.get(to));
    if (next.length) ranks.set(id, Math.max(Math.min(...next) - 1, 0));
  });

  const rows = [];
  steps.forEach((step) => {
    const rank = ranks.get(step.id);
    (rows[rank] = rows[rank] || []).push(step);
  });
  return rows.filter(Boolean);
}

// Keeps every step pointing at the right lines while the code is edited.
export function shiftMap(map, change) {
  const first = change.from.line + 1;
  const last = change.to.line + 1;
  const delta = change.text.length - (last - first + 1);
  if (!map || !delta) return map;
  return {
    ...map,
    steps: map.steps.map((step) => {
      const [start, end] = step.lines;
      if (end < first) return step;
      if (start > last) return { ...step, lines: [start + delta, end + delta] };
      const nextStart = Math.min(start, first);
      return { ...step, lines: [nextStart, Math.max(end + delta, nextStart)] };
    })
  };
}
