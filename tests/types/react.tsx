import type { ComponentType } from 'react';
import Importer, { type ImporterDefinition } from '../../dist/types/react';

const Component: ComponentType<ImporterDefinition> = Importer;
const element = <Component sheets={[]} onComplete={async () => {}} />;
void element;
