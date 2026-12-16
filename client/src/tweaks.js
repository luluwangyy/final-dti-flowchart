// Finds and edits the one value a step lets people play with.
// Number tweaks have a `range` of [min, max, step]. Other tweaks switch between `from` and `to`.
// `live` marks numbers the sketch reads again and again, so they can change without a restart.

const tokenize = (text) => text.match(/'[^']*'|[\d.]+|\w+|\s+|./g) || [];
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function splitTweak({ from, to }) {
  const a = tokenize(from);
  const b = tokenize(to);
  const index = a.findIndex((token, position) => token !== b[position]);
  return {
    prefix: a.slice(0, index).join(''),
    suffix: a.slice(index + 1).join(''),
    original: a[index],
    suggested: b[index]
  };
}

// Where the value sits in the code right now, or null if the code no longer contains it.
export function locateTweak(step, code) {
  if (!step || !step.tweak) return null;
  const { prefix, suffix, original, suggested } = splitTweak(step.tweak);
  const value = step.tweak.range ? '\\d*\\.?\\d+' : `${escapeRegExp(original)}|${escapeRegExp(suggested)}`;
  const pattern = new RegExp(`(${escapeRegExp(prefix)})(${value})${escapeRegExp(suffix)}`);
  const lines = code.split('\n');

  for (let line = step.lines[0]; line <= Math.min(step.lines[1], lines.length); line += 1) {
    const match = lines[line - 1].match(pattern);
    if (match) {
      const start = match.index + match[1].length;
      return { line, start, end: start + match[2].length, value: match[2], original, suggested, changed: match[2] !== original };
    }
  }
  return null;
}

function replaceAt(code, { line, start, end }, text) {
  const lines = code.split('\n');
  lines[line - 1] = lines[line - 1].slice(0, start) + text + lines[line - 1].slice(end);
  return lines.join('\n');
}

export function setTweak(step, code, value) {
  const found = locateTweak(step, code);
  if (!found) return code;
  const isOriginal = step.tweak.range && Number(value) === Number(found.original);
  return replaceAt(code, found, isOriginal ? found.original : String(value));
}

// Swaps live numbers for variables in the running copy, so a slider can update them in place.
export function connectLiveTweaks(steps, code) {
  const values = {};
  const connected = steps.reduce((current, step) => {
    const found = step.tweak && step.tweak.live && locateTweak(step, current);
    if (!found) return current;
    values[step.id] = Number(found.value);
    return replaceAt(current, found, `__flow.${step.id}`);
  }, code);
  return { code: connected, values };
}
