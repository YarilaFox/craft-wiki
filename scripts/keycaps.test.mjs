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

test('recognizes punctuation, space and arrow shortcuts from the VectorCraft reference', async () => {
  const { code } = await markdown.render(`| Keys | Action |
|---|---|
| Shift+~ | Curvature |
| , or Shift+, | Apply the last color |
| Shift+, or Shift+. | Change the size |
| ⌘+, or ⌘+Shift+, | Command shortcuts |
| Ctrl++, Ctrl+- | Zoom |
| Enter, or double-click | Open the dialog |
| Return, or double-click | Open the dialog on Mac |
| Space+Shift, held before you press | Rotate view |
| Arrow keys | Move |
| Shift+arrow keys | Move farther |
| P, +, -, Shift+C | Pen tools |`);
  assert.ok(code.includes(`<kbd>Shift</kbd>${separator}<kbd>~</kbd>`));
  assert.ok(code.includes(`<kbd>,</kbd> or <span class="wiki-shortcut"><kbd>Shift</kbd>${separator}<kbd>,</kbd>`));
  assert.ok(code.includes(`<kbd>Shift</kbd>${separator}<kbd>,</kbd></span> or `));
  assert.ok(code.includes(`⌘</span></kbd>${separator}<kbd>,</kbd></span> or <span class="wiki-shortcut">`));
  assert.ok(code.includes(`⌘</span></kbd>${separator}<kbd>Shift</kbd>${separator}<kbd>,</kbd>`));
  assert.ok(code.includes(`<kbd>+</kbd></span>, <span class="wiki-shortcut"><kbd>Ctrl</kbd>${separator}<kbd>-</kbd>`));
  assert.ok(code.includes('<kbd>Enter</kbd>, or double-click'));
  assert.ok(code.includes('<kbd>Return</kbd>, or double-click'));
  assert.ok(code.includes(`<kbd>Space</kbd>${separator}<kbd>Shift</kbd></span>, held before you press`));
  assert.ok(code.includes('<kbd>Arrow keys</kbd>'));
  assert.ok(code.includes(`<kbd>Shift</kbd>${separator}<kbd>arrow keys</kbd>`));
  assert.ok(code.includes('<kbd>P</kbd>, <kbd>+</kbd>, <kbd>-</kbd>, '));
});

test('distinguishes single-letter field names from keys and tool shortcuts', async () => {
  const { code } = await markdown.render(`Set **X** and **Y**. Press **V** or **A**. Use the Pen tool (**P**).

Type the exact position in **X**.

In vertical type, the position field is **Y**. Press **Y** to select the tool.

Set the position in **X**. **X**: swap fill and stroke. Set the width in **W**.

| Readout | What it shows |
|---|---|
| **W**, **H** | Width and height |

| Key | Action |
|---|---|
| **X** | Swap |`);
  assert.ok(code.includes('Set <strong>X</strong> and <strong>Y</strong>'));
  assert.ok(code.includes('position in <strong>X</strong>'));
  assert.ok(code.includes('position field is <strong>Y</strong>. Press <kbd>Y</kbd>'));
  assert.ok(code.includes('position in <strong>X</strong>. <kbd>X</kbd>: swap fill and stroke. Set the width in <strong>W</strong>'));
  assert.ok(code.includes('Press <kbd>V</kbd> or <kbd>A</kbd>. Use the Pen tool (<kbd>P</kbd>)'));
  assert.ok(code.includes('<strong>W</strong>, <strong>H</strong>'));
  assert.ok(code.includes('<td><kbd>X</kbd></td>'));
});

test('preserves shortcut prose without a leading verb', async () => {
  const { code } = await markdown.render(`**J** shows clipped highlights and shadows. **O** shows the mask.

Move the camera with **W**, **A**, **S** and **D**.

**X** shows the leftmost vertical guide and **Y** shows the topmost horizontal guide.`);
  for (const letter of 'JOWASD') assert.ok(code.includes(`<kbd>${letter}</kbd>`));
  assert.ok(code.includes('<strong>X</strong> shows'));
  assert.ok(code.includes('<strong>Y</strong> shows'));
});

test('keeps field context across abbreviations but stops at quoted sentence endings', async () => {
  const { code } = await markdown.render(`The position field is "ready." **X**: swap fill and stroke.

The position field, e.g. **X**, sets the horizontal value.

**Y**, i.e. the vertical position, is measured in points.`);
  assert.ok(code.includes('<kbd>X</kbd>: swap fill and stroke'));
  assert.ok(code.includes('e.g. <strong>X</strong>'));
  assert.ok(code.includes('<strong>Y</strong>, i.e.'));
});
