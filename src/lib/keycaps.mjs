// Existing guides use **Ctrl+S**, **⌘S** and plain text in shortcut columns.
// Recognize whole labels only. Inline code, links and authored <kbd> stay intact.
const modifier = /^(Ctrl|Control|Alt|Shift|Option|Cmd|Command|Fn|Space|[⌘⇧⌃⌥])\+/;
const key = /^(?:F(?:[1-9]|1\d|2[0-4])|Ctrl|Cmd|Shift|Option|Alt|Fn|Tab|Enter|Esc|Escape|Space|Spacebar|Backspace|[⌘⇧⌃⌥←→↑↓])$/;
// Single letters can be field names (X, Y, W, H), and Home and Delete can be menu items.
const contextualKey = /^(?:Command|Control|Return|Home|End|Delete|Insert|Page Up|Page Down|(?:Left|Right|Up|Down)(?: Arrow)?|[Aa]rrow(?: keys)?|[A-Z0-9+−=,.;’'/\[\]\\`~-])$/;
const protectedTags = new Set(['a', 'code', 'kbd']);
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
const text = (value) => ({ type: 'text', value });
const element = (tagName, children, properties = {}) => ({ type: 'element', tagName, properties, children });

function keycap(label) {
  if (['Cmd', 'Command', '⌘'].includes(label)) {
    return element('kbd', [
      element('span', [text('Command')], { class: 'sr-only' }),
      element('span', [text('⌘')], { 'aria-hidden': 'true' }),
    ]);
  }
  return element('kbd', [text(label)]);
}

function shortcut(value, explicit) {
  const children = [];
  let match;
  while ((match = modifier.exec(value))) {
    children.push(keycap(match[1]), element('span', [text('+')], { class: 'wiki-key-separator' }));
    value = value.slice(match[0].length);
  }
  while (value.length > 1 && /^[⌘⇧⌃⌥]/.test(value)) {
    children.push(keycap(value[0]));
    value = value.slice(1);
  }
  if (!key.test(value) && !((explicit || children.length) && contextualKey.test(value))) return;
  if (!children.length) return keycap(value);
  return element('span', [...children, keycap(value)], { class: 'wiki-shortcut' });
}

function shortcutColumn(cell, ctx) {
  const rowGroup = ctx.parent(ctx.parent(cell));
  if (rowGroup?.tagName !== 'tbody') return false;
  const head = ctx.parent(rowGroup).children.find((child) => child.tagName === 'thead');
  const row = head?.children.find((child) => child.tagName === 'tr');
  const header = row?.children[ctx.indexOf(cell)];
  return header && /^(?:Windows and Linux|macOS|Mac|Shortcuts?(?: on macOS)?|Keys?|Keys while dragging)$/.test(ctx.textContent(header));
}

// The guides also describe keys without a verb ("J shows clipped highlights").
// Keep coordinate and dimension labels in readouts as ordinary text.
function isFieldLabel(letter, context) {
  if ('XYWH'.includes(letter) && /\b(?:position|coordinate|width|height|field)\b/i.test(context)) return true;
  if ('XY'.includes(letter) && /\bX\b.*\bY\b/.test(context)) return true;
  if ('WH'.includes(letter) && /\bW\b.*\bH\b/.test(context)) return true;
  if ('YZ'.includes(letter) && context.includes('Rotation X, Y, Z')) return true;
  if ('HV'.includes(letter) && context.includes('H and V')) return true;
  if ('DA'.includes(letter) && context === 'D, A') return true;
  return letter === 'D' && /\bdistance\b/i.test(context);
}

// The same letter can identify a field and a shortcut in consecutive sentences.
function sentenceAt(node, ctx) {
  const parent = ctx.parent(node);
  const offset = parent.children.slice(0, ctx.indexOf(node))
    .reduce((length, child) => length + ctx.textContent(child).length, 0);
  // Mask abbreviation periods before uppercase labels without shifting the node offset.
  const content = ctx.textContent(parent).replace(/\b(?:e\.g|i\.e)\./gi, (match) => match.replaceAll('.', ' '));
  return sentences.segment(content).containing(offset)?.segment ?? '';
}

function hasKeyContext(node, ctx, value) {
  const parent = ctx.parent(node);
  if (parent.tagName === 'td' && shortcutColumn(parent, ctx)) return true;

  const { children } = parent;
  let index = ctx.indexOf(node);
  const before = children[index - 1]?.value ?? '';
  const after = children[index + 1]?.value ?? '';
  if (before.endsWith('(') && after.startsWith(')')) return true;

  // A single verb can introduce several keys, as in "Press **V** or **A**".
  while (children[index - 2]?.tagName === 'strong' && /^(?:, |,? (?:and|or) )$/.test(children[index - 1]?.value)) {
    index -= 2;
  }
  if (/\b(?:press|hold|holding|hit|release) $/i.test(children[index - 1]?.value ?? '')) return true;
  return /^[A-Z]$/.test(value) && !isFieldLabel(value, sentenceAt(node, ctx));
}

export const keycaps = {
  // Astro caches rendered Markdown by plugin name and options, excluding visitor code.
  name: 'wiki-keycaps-v6',
  element: {
    filter: ['strong', 'td', 'table'],
    visit(node, ctx) {
      for (let ancestor = ctx.parent(node); ancestor; ancestor = ctx.parent(ancestor)) {
        if (protectedTags.has(ancestor.tagName)) return;
      }
      if (node.tagName === 'table') {
        const head = node.children.find((child) => child.tagName === 'thead');
        const row = head?.children.find((child) => child.tagName === 'tr');
        const labels = row?.children.filter((cell) => cell.tagName === 'th').map((cell) => ctx.textContent(cell));
        if (labels?.length === 3 && labels[1] === 'Windows and Linux' && /^(Mac|macOS)$/.test(labels[2])) {
          ctx.setProperty(node, 'data-shortcuts', 'platforms');
        }
        return;
      }
      if (node.children.length !== 1 || node.children[0].type !== 'text') return;
      const value = node.children[0].value;
      if (node.tagName === 'strong') return shortcut(value, hasKeyContext(node, ctx, value));
      if (!shortcutColumn(node, ctx)) return;
      // A comma after "⌘+" is a key. A comma after "Ctrl++" separates shortcuts.
      const parts = value.split(/((?<=\S)(?<![^\s+]\+), | or | and | \([^()]+\))/);
      const children = parts.map((part) => shortcut(part, true) ?? text(part));
      if (children.some((child) => child.type === 'element')) {
        ctx.replaceNode(node.children[0], children);
      }
    },
  },
};
