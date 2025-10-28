import { render, h } from 'preact';

import Importer from './importer';
import type { ComponentType } from 'react';
export * from './types';

import './index.css';
import { ImporterDefinition } from './types';

export default (Importer as unknown) as ComponentType<ImporterDefinition>;

export function renderImporter(
  element: HTMLElement,
  props: ImporterDefinition
) {
  render(h(Importer, props), element);
}
