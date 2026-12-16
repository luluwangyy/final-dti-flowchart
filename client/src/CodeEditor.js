import React, { useEffect, useRef } from 'react';
import CodeMirror from 'codemirror';
import 'codemirror/lib/codemirror.css';
import 'codemirror/mode/javascript/javascript';
import 'codemirror/mode/htmlmixed/htmlmixed';
import 'codemirror/mode/css/css';

const MODES = { javascript: 'javascript', html: 'htmlmixed', css: 'css' };

// Replaces only the part that differs, so scroll position and undo survive.
function syncDocument(doc, value) {
  const current = doc.getValue();
  if (current === value) return;
  const limit = Math.min(current.length, value.length);
  let head = 0;
  while (head < limit && current[head] === value[head]) head += 1;
  let tail = 0;
  while (tail < limit - head && current[current.length - 1 - tail] === value[value.length - 1 - tail]) tail += 1;
  doc.replaceRange(
    value.slice(head, value.length - tail),
    doc.posFromIndex(head),
    doc.posFromIndex(current.length - tail),
    '+sync'
  );
}

// One CodeMirror document per file, so each file keeps its own undo history.
function CodeEditor({ source, file, documentKey, highlight, tweak, onChange, onPickLine, onRun }) {
  const hostRef = useRef(null);
  const editorRef = useRef(null);
  const docsRef = useRef({});
  const syncingRef = useRef(false);
  const markedRef = useRef([]);
  const scrolledToRef = useRef(null);
  const tweakMarkRef = useRef(null);
  const handlersRef = useRef({});
  handlersRef.current = { file, onChange, onPickLine, onRun };

  useEffect(() => {
    const host = hostRef.current;
    Object.keys(MODES).forEach((id) => {
      docsRef.current[id] = CodeMirror.Doc('', MODES[id]);
    });
    const run = () => handlersRef.current.onRun();
    const editor = CodeMirror(host, {
      value: docsRef.current.javascript,
      theme: 'flow',
      lineNumbers: true,
      tabSize: 2,
      indentUnit: 2,
      extraKeys: { 'Ctrl-Enter': run, 'Cmd-Enter': run, Esc: () => editor.getInputField().blur() }
    });
    editor.getInputField().setAttribute('aria-label', 'Code editor. Press Escape to leave.');
    editor.on('change', (instance, change) => {
      if (syncingRef.current) return;
      const { file: current, onChange: notify } = handlersRef.current;
      notify(current, instance.getValue(), change);
    });
    const pickLine = () => {
      if (!editor.somethingSelected()) handlersRef.current.onPickLine(editor.getCursor().line + 1);
    };
    editor.getWrapperElement().addEventListener('click', pickLine);
    editorRef.current = editor;

    const observer = new ResizeObserver(() => editor.refresh());
    observer.observe(host);
    return () => {
      observer.disconnect();
      host.innerHTML = '';
    };
  }, []);

  useEffect(() => {
    syncingRef.current = true;
    Object.keys(MODES).forEach((id) => syncDocument(docsRef.current[id], source[id]));
    syncingRef.current = false;
  }, [source]);

  useEffect(() => {
    Object.values(docsRef.current).forEach((doc) => doc.clearHistory());
    editorRef.current.scrollTo(0, 0);
    scrolledToRef.current = null;
  }, [documentKey]);

  useEffect(() => {
    const editor = editorRef.current;
    if (editor.getDoc() !== docsRef.current[file]) editor.swapDoc(docsRef.current[file]);
  }, [file]);

  const start = highlight ? highlight.start : 0;
  const end = highlight ? highlight.end : 0;
  const id = highlight ? highlight.id : null;
  const follow = Boolean(highlight && highlight.follow);

  useEffect(() => {
    const editor = editorRef.current;
    const doc = docsRef.current.javascript;
    markedRef.current.forEach((line) => doc.removeLineClass(line, 'wrap', 'is-step-line'));
    markedRef.current = [];
    if (!id) {
      scrolledToRef.current = null;
      return;
    }
    for (let line = start - 1; line < Math.min(end, doc.lineCount()); line += 1) {
      markedRef.current.push(doc.addLineClass(line, 'wrap', 'is-step-line'));
    }
    if (scrolledToRef.current === id) return;
    scrolledToRef.current = id;
    if (follow && editor.getDoc() === doc) {
      editor.scrollTo(0, Math.max(editor.heightAtLine(start - 1, 'local') - 28, 0));
    }
  }, [id, start, end, follow, file]);

  // Outlines the value a tweak will change, and fills it in once it has changed.
  const tweakLine = tweak ? tweak.line - 1 : -1;
  const tweakStart = tweak ? tweak.start : 0;
  const tweakEnd = tweak ? tweak.end : 0;
  const tweakChanged = Boolean(tweak && tweak.changed);

  useEffect(() => {
    if (tweakMarkRef.current) tweakMarkRef.current.clear();
    tweakMarkRef.current = null;
    if (tweakLine < 0) return;
    const from = { line: tweakLine, ch: tweakStart };
    const to = { line: tweakLine, ch: tweakEnd };
    tweakMarkRef.current = docsRef.current.javascript.markText(from, to, {
      className: tweakChanged ? 'tweak-value is-changed' : 'tweak-value'
    });
  }, [source.javascript, tweakLine, tweakStart, tweakEnd, tweakChanged]);

  useEffect(() => {
    const editor = editorRef.current;
    if (tweakLine < 0 || !follow || editor.getDoc() !== docsRef.current.javascript) return;
    // Scrolls inside the editor only. CodeMirror's own scrollIntoView also moves the page.
    const box = editor.charCoords({ line: tweakLine, ch: tweakEnd }, 'local');
    const view = editor.getScrollInfo();
    const textWidth = view.clientWidth - editor.getGutterElement().offsetWidth;
    if (box.bottom + 44 > view.top + view.clientHeight || box.top < view.top) {
      editor.scrollTo(null, box.top - view.clientHeight / 2);
    }
    if (box.right + 44 > view.left + textWidth) editor.scrollTo(box.right + 44 - textWidth, null);
  }, [id, follow, file, tweakLine, tweakEnd]);

  return <div className="code-editor" ref={hostRef} />;
}

export default CodeEditor;
