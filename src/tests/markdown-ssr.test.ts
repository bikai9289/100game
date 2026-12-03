import assert from 'node:assert/strict';
import { it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown } from '@/components/markdown/markdown';

it('includes Markdown policy content in the initial server response', () => {
  const html = renderToStaticMarkup(
    createElement(Markdown, {
      content:
        '## Information We Collect\n\nWe store submitted scores.\n\n- Browser storage\n- Contact messages',
    })
  );
  assert.match(html, /<h2 id="information-we-collect">/);
  assert.match(html, /<p>We store submitted scores\.<\/p>/);
  assert.match(html, /<li>Browser storage<\/li>/);
  assert.match(html, /<li>Contact messages<\/li>/);
});

it('renders the supplied content for each server render without a loading state', () => {
  const first = renderToStaticMarkup(
    createElement(Markdown, { content: 'First policy' })
  );
  const second = renderToStaticMarkup(
    createElement(Markdown, { content: 'Updated policy' })
  );
  assert.match(first, /<p>First policy<\/p>/);
  assert.match(second, /<p>Updated policy<\/p>/);
  assert.doesNotMatch(second, /First policy|Loading/);
});
