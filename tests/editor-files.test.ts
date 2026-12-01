import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyEditorShortcut,
  nextUntitledEditorFile,
  readEditorFiles,
  FILES_KEY,
} from '../src/core/editor-files';
import { compile } from '../src/core/parser';

test('emptyEditorShortcut maps Ctrl+N to tab, Ctrl+Shift+N to right split, and leaves Cmd+N untouched', () => {
  assert.equal(
    emptyEditorShortcut({ ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, code: 'KeyN', key: 'n' }),
    'tab'
  );
  assert.equal(
    emptyEditorShortcut({ ctrlKey: true, metaKey: false, altKey: false, shiftKey: true, code: 'KeyN', key: 'N' }),
    'split'
  );
  // Cmd+N (OS new window) and Alt+Ctrl+N must NOT be captured
  assert.equal(
    emptyEditorShortcut({ ctrlKey: false, metaKey: true, altKey: false, shiftKey: false, code: 'KeyN', key: 'n' }),
    undefined
  );
  assert.equal(
    emptyEditorShortcut({ ctrlKey: true, metaKey: true, altKey: false, shiftKey: false, code: 'KeyN', key: 'n' }),
    undefined
  );
  assert.equal(
    emptyEditorShortcut({ ctrlKey: true, metaKey: false, altKey: true, shiftKey: false, code: 'KeyN', key: 'n' }),
    undefined
  );
});

test('nextUntitledEditorFile allocates sequential untitled-N.syn names and reuses freed slots', () => {
  const first = nextUntitledEditorFile([{ name: 'score.syn', title: 'Untitled score' }]);
  assert.deepEqual(first, { title: 'Untitled 1', name: 'untitled-1.syn' });

  const second = nextUntitledEditorFile([
    { name: 'score.syn', title: 'Untitled score' },
    { name: 'untitled-1.syn', title: 'Untitled 1' },
  ]);
  assert.deepEqual(second, { title: 'Untitled 2', name: 'untitled-2.syn' });

  // After closing untitled-1.syn, slot 1 is cleanly reused
  const reused = nextUntitledEditorFile([
    { name: 'score.syn', title: 'Untitled score' },
    { name: 'untitled-2.syn', title: 'Untitled 2' },
  ]);
  assert.deepEqual(reused, { title: 'Untitled 1', name: 'untitled-1.syn' });

  // Empty editor source compiles cleanly under live allowSilence mode and persists via readEditorFiles
  const emptyCompiled = compile('', 3181, 0, 0, true);
  assert.deepEqual(emptyCompiled.diagnostics, []);
  assert.equal(emptyCompiled.events.length, 0);

  const saved = readEditorFiles({
    getItem: k =>
      k === FILES_KEY
        ? JSON.stringify([
            { id: 'editor', name: 'score.syn', title: 'Untitled score', source: 's220' },
            { id: 'file-1', name: 'untitled-1.syn', title: 'Untitled 1', source: '' },
          ])
        : null,
  });
  assert.equal(saved.length, 2);
  assert.equal(saved[1].source, '');
});
