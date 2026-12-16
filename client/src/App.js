import React, { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import './styles.css';
import CodeEditor from './CodeEditor';
import ConnectDialog, { accessHeaders } from './ConnectDialog';
import Dialog from './Dialog';
import Flowchart from './Flowchart';
import { buildLocalMap, buildMapFromMermaid, shiftMap } from './analyze';
import { CREATIVE_EXAMPLES } from './creativeExamples';
import { FLOW_MAPS } from './flowMaps';
import { connectLiveTweaks, locateTweak, setTweak } from './tweaks';
import { BackIcon, CloseIcon, HelpIcon, MoonIcon, NextIcon, SunIcon } from './icons';

// A published build has no AI server unless one was set when it was built. Without one, the AI button stays hidden.
const API_URL = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://127.0.0.1:5050');
const OWN_CODE = -1;
const LAYOUT_DELAY = 60;
const RESTART_DELAY = 220;
const EMPTY_SOURCE = { javascript: '', html: '', css: '' };
const FILES = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' }
];

const isEmpty = (source) => !Object.values(source).some((value) => value.trim());
const sameSource = (a, b) => FILES.every(({ id }) => a[id] === b[id]);
const exampleMap = (index) => ({ kind: 'example', ...FLOW_MAPS[index] });
const scrollBehavior = () =>
  (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

function buildPreview(source, map, run) {
  const { code, values } = connectLiveTweaks(map ? map.steps : [], source.javascript);
  const script = code.replace(/<\/script/gi, '<\\/script');
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8">',
    `<script>var __flow=${JSON.stringify(values)};`,
    'addEventListener("error",function(e){parent.postMessage({flowError:e.message||"Something went wrong."},"*")});',
    'addEventListener("message",function(e){if(e.source===parent&&e.data&&e.data.flowValues)Object.assign(__flow,e.data.flowValues)})</script>',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<style>${source.css}</style>`,
    `</head><body>${source.html}<script>${script}</script></body></html><!-- run ${run} -->`
  ].join('');
}

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#000000' : '#f5f5f7';
  }, [theme]);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    window.localStorage.setItem('flow-theme', next);
    setTheme(next);
  };
  return [theme, toggle];
}

function App() {
  const [theme, toggleTheme] = useTheme();
  const [exampleIndex, setExampleIndex] = useState(0);
  const [source, setSource] = useState(CREATIVE_EXAMPLES[0].source);
  const [preview, setPreview] = useState(() => ({
    source: CREATIVE_EXAMPLES[0].source,
    document: buildPreview(CREATIVE_EXAMPLES[0].source, FLOW_MAPS[0], 0),
    delay: LAYOUT_DELAY
  }));
  const [previewDocument, setPreviewDocument] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [map, setMap] = useState(() => exampleMap(0));
  const [file, setFile] = useState('javascript');
  const [selection, setSelection] = useState(null);
  const [dialog, setDialog] = useState('');
  const [access, setAccess] = useState(null);
  const [aiState, setAiState] = useState({ busy: false, error: '' });

  const ownSourceRef = useRef(EMPTY_SOURCE);
  const sourceRef = useRef(source);
  const iframeRef = useRef(null);
  const runCountRef = useRef(0);
  const codePanelRef = useRef(null);
  const mapPanelRef = useRef(null);
  sourceRef.current = source;

  const example = CREATIVE_EXAMPLES[exampleIndex];
  const selectedIndex = map && selection ? map.steps.findIndex((item) => item.id === selection.id) : -1;
  const step = selectedIndex >= 0 ? map.steps[selectedIndex] : null;
  const hasUnrunEdits = !sameSource(source, preview.source);
  const isChanged = example && !sameSource(source, example.source);

  // Sketches read the window size as they start, so load them once the frame has been laid out.
  const { document: nextDocument, delay: previewDelay } = preview;
  useEffect(() => {
    const timer = window.setTimeout(() => setPreviewDocument(nextDocument), previewDelay);
    return () => window.clearTimeout(timer);
  }, [nextDocument, previewDelay]);

  useEffect(() => {
    const onMessage = (event) => {
      if (iframeRef.current && event.source === iframeRef.current.contentWindow && event.data?.flowError) {
        setPreviewError(String(event.data.flowError));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!selection) return;
    const card = mapPanelRef.current.querySelector(`[data-step="${window.CSS.escape(selection.id)}"]`);
    if (card && selection.follow) card.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
  }, [selection]);

  const runSource = (nextSource, nextMap, delay = LAYOUT_DELAY) => {
    runCountRef.current += 1;
    setPreviewError('');
    setPreview({ source: nextSource, document: buildPreview(nextSource, nextMap, runCountRef.current), delay });
  };

  const openExample = (index) => {
    if (exampleIndex === OWN_CODE) ownSourceRef.current = source;
    const nextSource = index === OWN_CODE ? ownSourceRef.current : CREATIVE_EXAMPLES[index].source;
    const nextMap = index === OWN_CODE ? buildLocalMap(nextSource.javascript) : exampleMap(index);
    setExampleIndex(index);
    setSource(nextSource);
    setMap(nextMap);
    setSelection(null);
    setFile('javascript');
    setAiState({ busy: false, error: '' });
    runSource(nextSource, nextMap);
  };

  const run = () => {
    if (exampleIndex === OWN_CODE && map?.kind !== 'ai') {
      setMap(buildLocalMap(source.javascript));
      setSelection(null);
    }
    runSource(source, map);
  };

  const editSource = (changedFile, value, change) => {
    setSource((current) => ({ ...current, [changedFile]: value }));
    if (changedFile !== 'javascript') return;
    const replacedEverything = change.from.line === 0 && change.from.ch === 0 &&
      change.text.length === value.split('\n').length && change.removed.length > 1;
    if (replacedEverything) {
      setExampleIndex(OWN_CODE);
      setMap(null);
      setSelection(null);
    } else {
      setMap((current) => shiftMap(current, change));
    }
  };

  const select = useCallback((id, follow = true) => {
    setSelection(id ? { id, follow } : null);
    if (id) setFile('javascript');
  }, []);

  const pickLine = (line) => {
    if (file !== 'javascript' || !map) return;
    const match = map.steps
      .filter(({ lines }) => line >= lines[0] && line <= lines[1])
      .sort((a, b) => (a.lines[1] - a.lines[0]) - (b.lines[1] - b.lines[0]))[0];
    if (match) select(match.id, false);
  };

  const tweak = locateTweak(step, source.javascript);

  const changeTweak = (value) => {
    const nextSource = { ...source, javascript: setTweak(step, source.javascript, value) };
    setFile('javascript');
    setSource(nextSource);
    if (step.tweak.live && !hasUnrunEdits && !previewError) {
      iframeRef.current.contentWindow.postMessage({ flowValues: { [step.id]: Number(value) } }, '*');
      setPreview((current) => ({ ...current, source: nextSource }));
    } else {
      runSource(nextSource, map, RESTART_DELAY);
    }
  };

  const improveWithAI = async (nextAccess = access) => {
    if (!nextAccess) {
      setDialog('connect');
      return;
    }
    const requested = source;
    setAiState({ busy: true, error: '' });
    try {
      const response = await axios.post(
        `${API_URL}/generate-flowchart`,
        {
          code: requested.javascript,
          htmlCode: requested.html || '<!-- No HTML provided -->',
          cssCode: requested.css || '/* No CSS provided */',
          longestSection: 'JavaScript'
        },
        { headers: accessHeaders(nextAccess) }
      );
      const nextMap = await buildMapFromMermaid(response.data.mermaid, requested.javascript);
      if (sourceRef.current.javascript === requested.javascript) {
        setMap(nextMap);
        setSelection(null);
      }
      setAiState({ busy: false, error: '' });
    } catch (error) {
      setAiState({
        busy: false,
        error: error.response?.data?.error || 'The AI couldn’t improve this flowchart, but the one below still works.'
      });
    }
  };

  return (
    <div className="app">
      <header className="topbar glass">
        <span className="brand">Flow</span>
        <select
          className="picker"
          aria-label="Choose a sketch"
          value={exampleIndex}
          onChange={(event) => openExample(Number(event.target.value))}
        >
          {CREATIVE_EXAMPLES.map((item, index) => (
            <option key={item.name} value={index}>{item.name}</option>
          ))}
          <option value={OWN_CODE}>Your own code</option>
        </select>
        <div className="topbar-actions">
          <button
            className="icon-button"
            type="button"
            aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
            title={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button className="icon-button" type="button" aria-label="How Flow works" title="How Flow works" onClick={() => setDialog('help')}>
            <HelpIcon />
          </button>
        </div>
      </header>

      <main className={'workspace' + (step ? ' has-step' : '')}>
        <section className="panel map-panel" aria-label="Flowchart" ref={mapPanelRef}>
          <div className="map-scroll">
            <header className="map-heading">
              <div>
                <h1>Flowchart</h1>
              </div>
              {API_URL && map && exampleIndex === OWN_CODE && map.kind !== 'ai' && (
                <button className="button" type="button" disabled={aiState.busy} onClick={() => improveWithAI()}>
                  {aiState.busy ? 'Reading your code…' : 'Improve with AI'}
                </button>
              )}
            </header>
            {aiState.error && <p className="form-error" role="alert">{aiState.error}</p>}
            {map ? (
              <Flowchart map={map} selectedId={step ? step.id : null} onSelect={select} />
            ) : (
              <div className="empty">
                <h2>Map your own sketch</h2>
                <p>Paste your JavaScript into the code panel and press Run.</p>
              </div>
            )}
          </div>

          {map && (
            <div className="step-card glass">
              {step ? (
                <>
                  <div className="step-card-text" aria-live="polite">
                    <h2>{step.title}</h2>
                    <p>{step.what}</p>
                  </div>
                  <div className="step-card-actions">
                    {tweak && step.tweak.range && (
                      <label className="tweak-slider">
                        <input
                          type="range"
                          aria-label={`Value on line ${tweak.line}`}
                          min={step.tweak.range[0]}
                          max={step.tweak.range[1]}
                          step={step.tweak.range[2]}
                          value={Number(tweak.value)}
                          style={{ '--filled': `${((Number(tweak.value) - step.tweak.range[0]) / (step.tweak.range[1] - step.tweak.range[0])) * 100}%` }}
                          onChange={(event) => changeTweak(event.target.value)}
                        />
                        <output>{Number(tweak.value)}</output>
                      </label>
                    )}
                    {tweak && (
                      <button className="button button-primary" type="button" onClick={() => changeTweak(tweak.changed ? tweak.original : tweak.suggested)}>
                        {!tweak.changed && step.tweak.label}
                        {tweak.changed && (step.tweak.range ? `Back to ${Number(tweak.original)}` : 'Undo change')}
                      </button>
                    )}
                    <button
                      className="button show-code"
                      type="button"
                      onClick={() => codePanelRef.current.scrollIntoView({ block: 'start', behavior: scrollBehavior() })}
                    >
                      Show code
                    </button>
                    {!tweak && (
                      <span className="step-lines">
                        {step.lines[0] === step.lines[1] ? `Line ${step.lines[0]}` : `Lines ${step.lines[0]}–${step.lines[1]}`}
                      </span>
                    )}
                    <span className="step-nav">
                      <button className="icon-button" type="button" aria-label="Previous step" disabled={selectedIndex === 0} onClick={() => select(map.steps[selectedIndex - 1].id)}><BackIcon /></button>
                      <span>{selectedIndex + 1} of {map.steps.length}</span>
                      <button className="icon-button" type="button" aria-label="Next step" disabled={selectedIndex === map.steps.length - 1} onClick={() => select(map.steps[selectedIndex + 1].id)}><NextIcon /></button>
                    </span>
                  </div>
                  <button className="icon-button step-close" type="button" aria-label="Close step" onClick={() => select(null)}><CloseIcon /></button>
                </>
              ) : (
                <>
                  <p>Pick any step to see its code, or start at the beginning.</p>
                  <button className="button button-primary" type="button" onClick={() => select(map.steps[0].id)}>Start from step 1</button>
                </>
              )}
            </div>
          )}
        </section>

        <section className="panel preview-panel" aria-label="Preview">
          {isEmpty(preview.source) ? (
            <div className="empty"><p>Your sketch will play here.</p></div>
          ) : (
            <iframe ref={iframeRef} title="Preview of the running sketch" sandbox="allow-scripts" srcDoc={previewDocument} />
          )}
          {previewError && <p className="preview-error glass" role="alert">The sketch has a problem: {previewError}</p>}
        </section>

        <section className="panel code-panel" aria-label="Code" ref={codePanelRef}>
          <header className="code-heading">
            <div className="segmented" role="group" aria-label="Files">
              {FILES.map((item) => (
                <button key={item.id} type="button" aria-pressed={file === item.id} onClick={() => setFile(item.id)}>{item.label}</button>
              ))}
            </div>
            <div className="code-actions">
              {isChanged && <button className="button" type="button" onClick={() => openExample(exampleIndex)}>Reset</button>}
              <button
                className={'button' + (hasUnrunEdits ? ' button-primary' : '')}
                type="button"
                title="Ctrl or Command + Enter"
                disabled={isEmpty(source)}
                onClick={run}
              >
                Run
              </button>
            </div>
          </header>
          <CodeEditor
            source={source}
            file={file}
            documentKey={exampleIndex}
            highlight={step ? { id: step.id, start: step.lines[0], end: step.lines[1], follow: selection.follow } : null}
            tweak={tweak}
            onChange={editSource}
            onPickLine={pickLine}
            onRun={run}
          />
        </section>
      </main>

      {dialog === 'connect' && (
        <ConnectDialog
          apiUrl={API_URL}
          onClose={() => setDialog('')}
          onConnected={(nextAccess) => {
            setAccess(nextAccess);
            setDialog('');
            improveWithAI(nextAccess);
          }}
        />
      )}

      {dialog === 'help' && (
        <Dialog title="How Flow works" onClose={() => setDialog('')}>
          <p>Flow helps you work out how a creative-coding sketch does what it does.</p>
          <ol>
            <li>Pick a step in the flowchart and its code lights up.</li>
            <li>Drag the slider to change the outlined value and see what happens in the preview.</li>
            <li>It works the other way too: click a line of code to find its step.</li>
            <li>Got your own sketch? Choose “Your own code” in the menu and paste it in.</li>
          </ol>
          {access && (
            <button className="button" type="button" onClick={() => { setAccess(null); setDialog(''); }}>Disconnect AI</button>
          )}
        </Dialog>
      )}
    </div>
  );
}

export default App;
