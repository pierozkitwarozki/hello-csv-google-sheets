import type { ComponentType } from 'preact';
import Importer, { type ImporterDefinition } from '../../dist/types/index';

const Component: ComponentType<ImporterDefinition> = Importer;
const element = <Component sheets={[]} onComplete={async () => {}} />;
void element;
