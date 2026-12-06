// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { boxText, offsetOf, pointAt, runsHtml } from './liveDom';

const box = (html: string): HTMLDivElement => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div;
};

describe('the live box', () => {
  it('gives back the text it shows, signs and new lines included', () => {
    for (const text of ['a **b** c', 'one\n> two\n', '', '<b>&amp;</b>', 'x\n\n', '- a\n- b\n']) {
      expect(boxText(box(runsHtml(text)))).toBe(text);
    }
  });

  it("reads the browser's own line breaks and blocks", () => {
    expect(boxText(box('a<br>b'))).toBe('a\nb');
    expect(boxText(box('a<div>b</div><div>c</div>'))).toBe('a\nb\nc');
    // Left after deleting everything
    expect(boxText(box('<br>'))).toBe('');
  });

  it('maps offsets to DOM positions and back', () => {
    const text = 'say **hi**\n- yes\n1. no';
    const div = box(runsHtml(text));
    for (let at = 0; at <= text.length; at++) {
      const [node, offset] = pointAt(div, at);
      expect(offsetOf(div, node, offset)).toBe(at);
    }
  });

  it('puts each list item in a block, its line break included', () => {
    expect(runsHtml('- a\nb')).toBe(
      '<span class="m-item"><span class="m-bullet m-sign">- </span>a\n</span>b'
    );
  });
});
