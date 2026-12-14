import { useImporterDefinition } from '../importer/hooks';

export default function PreparingPreview() {
  const { preparingMessage = 'Preparing data preview…' } =
    useImporterDefinition();
  return (
    <div className="hello-csv-preparing" role="status" aria-live="polite">
      <span className="hello-csv-spinner" aria-hidden="true" />
      <span>{preparingMessage}</span>
    </div>
  );
}
