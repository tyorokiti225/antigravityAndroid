import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeHtml } from '../src/sanitizer.js';

test('sanitizeHtml strips dangerous tags, event handlers, and javascript URIs', () => {
  const dirty = [
    '<div onclick="alert(1)" class="msg">',
    '<p>Hello <strong>World</strong></p>',
    '<script>fetch("https://evil.example")</script>',
    '<style>body{display:none}</style>',
    '<iframe src="https://evil.example"></iframe>',
    '<a href="javascript:alert(2)" onmouseover="evil()">Link</a>',
    '<img src="https://example.com/a.png" onerror="alert(3)" />',
    '<pre><code>const x = 1 &lt; 2;</code></pre>',
    '</div>',
  ].join('');

  const clean = sanitizeHtml(dirty);

  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('<style'), false);
  assert.equal(clean.includes('<iframe'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('onmouseover'), false);
  assert.equal(clean.includes('onerror'), false);
  assert.equal(clean.includes('javascript:'), false);

  assert.equal(clean.includes('<strong>World</strong>'), true);
  assert.equal(clean.includes('<pre><code>const x = 1 &lt; 2;</code></pre>'), true);
  assert.equal(clean.includes('href="#"'), true);
});
