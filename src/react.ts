import type { ComponentType } from 'react';
import Importer from './importer';
import type { ImporterDefinition } from './types';

export * from './types';
export { renderImporter } from './index';
export default Importer as ComponentType<ImporterDefinition>;
