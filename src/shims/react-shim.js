import { createElement } from 'react';
import { createRoot } from 'react-dom/client';

export * from 'react';
export { createElement as h };

const roots = new WeakMap();

export function render(node, element) {
  let root = roots.get(element);
  if (!root) {
    root = createRoot(element);
    roots.set(element, root);
  }
  root.render(node);
}
