import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { keycaps } from '../src/lib/keycaps.mjs';

const markdown = await createSatteriMarkdownProcessor({ hastPlugins: [keycaps], syntaxHighlight: false });
const separator = '<span class="wiki-key-separator">+</span>';

test('shortcut columns keep lists, punctuation and macOS Command distinct', async () => {
  const { code } = await markdown.render(`| Command | Windows and Linux | macOS |
|---|---|---|
| Selection | V, A | V, A |
| Arrange | Ctrl+], Ctrl+[ | Cmd+], Cmd+[ |
| Zoom | Ctrl+=, Ctrl+- | Cmd+=, Cmd+- |
| Save As | Ctrl+Shift+S | Cmd+Shift+S |`);
  assert.match(code, /<td><kbd>V<\/kbd>, <kbd>A<\/kbd><\/td>/);
  assert.equal(code.match(/<kbd>/g).length, 26);
  assert.match(code, /<table data-shortcuts="platforms">/);
  assert.equal(code.match(/⌘/g).length, 5);
  assert.ok(code.includes(`<kbd>Ctrl</kbd>${separator}<kbd>]</kbd>`));
  assert.ok(code.includes(`<kbd>Shift</kbd>${separator}<kbd>S</kbd>`));
  assert.doesNotMatch(code, /Cmd/);
});

test('handles bold chords, literal plus and compact Mac notation without touching code or menu items', async () => {
  const { code } = await markdown.render(
    'Press **Ctrl++** or **⇧⌘S**. Press **Delete**. On **Home**, click **Delete**. Use `Ctrl+N` or <kbd>F4</kbd>.'
  );
  assert.ok(code.includes(`<kbd>Ctrl</kbd>${separator}<kbd>+</kbd>`));
  assert.match(code, /<kbd>⇧<\/kbd>.*⌘.*<kbd>S<\/kbd>/);
  assert.ok(code.includes('<kbd>Delete</kbd>'));
  assert.ok(code.includes('On <strong>Home</strong>, click <strong>Delete</strong>'));
  assert.ok(code.includes('<code>Ctrl+N</code> or <kbd>F4</kbd>'));
});

test('leaves nested shortcut markup inside links unchanged', async () => {
  const { code } = await markdown.render(
    '[***Ctrl+S***](/guide/) and [**Ctrl+P**](/print/). Press **Ctrl+A**.'
  );
  assert.ok(code.includes('<a href="/guide/"><em><strong>Ctrl+S</strong></em></a>') ||
    code.includes('<a href="/guide/"><strong><em>Ctrl+S</em></strong></a>'));
  assert.ok(code.includes('<a href="/print/"><strong>Ctrl+P</strong></a>'));
  assert.ok(code.includes(`<kbd>Ctrl</kbd>${separator}<kbd>A</kbd>`));
});
