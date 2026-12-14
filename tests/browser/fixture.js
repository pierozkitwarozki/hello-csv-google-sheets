import React from 'react';
import { createRoot } from 'react-dom/client';
import Importer, { renderImporter } from '../../dist/react/index.es.js';
import '../../dist/react/hello-csv-custom-file.css';

const options = new URLSearchParams(location.search);
const count = Number(options.get('rows') || 5000);
const invalid = options.has('invalid');
const duplicates = options.has('duplicates');
window.preparationAttempts = 0;
window.suggestionAttempts = 0;
const columns = [
  {
    id: 'invoice',
    label: 'Invoice',
    type: 'string',
    validators: [{ validate: 'required' }, { validate: 'unique' }],
  },
  {
    id: 'amount',
    label: 'Amount',
    type: 'number',
    validators: [
      {
        validate: 'custom',
        key: 'positive',
        validateFn: (value) => (Number(value) > 0 ? null : 'Must be positive'),
      },
    ],
  },
  { id: 'locked', label: 'Locked', type: 'string', isReadOnly: true },
  {
    id: 'double',
    label: 'Double',
    type: 'calculated',
    typeArguments: { getValue: (row) => Number(row.amount) * 2 },
  },
  {
    id: 'currency',
    label: 'Currency',
    type: 'enum',
    typeArguments: {
      values: [
        { value: 'PLN', label: 'Polish zloty' },
        { value: 'EUR', label: 'Euro' },
      ],
    },
  },
  ...Array.from({ length: 18 }, (_, index) => ({
    id: `extra${index}`,
    label: `Extra ${index}`,
    type: 'string',
  })),
];
if (options.has('references'))
  columns.push({
    id: 'country',
    label: 'Country',
    type: 'reference',
    typeArguments: { sheetId: 'countries', sheetColumnId: 'countryCode' },
  });
if (options.has('tallRows'))
  columns[0].customRender = (value) =>
    React.createElement('div', { style: { height: '90px' } }, value);
const regularColumns = columns.filter(
  (column) => column.type !== 'calculated' && column.type !== 'reference'
);
if (options.has('references')) regularColumns.push({ id: 'countryCode' });
const data = Array.from({ length: count }, (_, index) =>
  regularColumns.map(
    (column) =>
      ({
        invoice:
          duplicates && index < 2
            ? 'duplicate'
            : `INV-${String(index + 1).padStart(5, '0')}`,
        amount: invalid && index % 5 === 0 ? -1 : index + 1,
        locked: 'unchanged',
        currency: 'PLN',
        countryCode: index % 2 === 0 ? 'PL' : 'DE',
      })[column.id] ?? `value-${index + 1}`
  )
);
const file = new File(
  [
    [regularColumns.map((column) => column.id), ...data]
      .map((row) => row.join(','))
      .join('\n'),
  ],
  'invoices.csv',
  { type: 'text/csv' }
);
window.submitted = null;
const sheets = [{ id: 'invoices', label: 'Invoices', columns }];
if (options.has('references'))
  sheets.push({
    id: 'countries',
    label: 'Countries',
    columns: [
      {
        id: 'countryCode',
        label: 'Country code',
        type: 'string',
      },
    ],
  });
const props = {
  file,
  sheets,
  skipHeaderMapping: !options.has('mapping'),
  preventUploadOnValidationErrors: options.has('preventErrors'),
  onDataColumnsMapped: options.has('preparationError')
    ? async (data) => {
        window.preparationAttempts++;
        if (window.preparationAttempts === 1)
          throw new Error('Synthetic mapping failure');
        return data;
      }
    : undefined,
  onComplete: async (state) => {
    window.submitted = state.sheetData[0].rows;
  },
};
const container = document.getElementById('app');
const runtime = options.get('runtime');
if (runtime === 'react-render') renderImporter(container, props);
else if (runtime === 'preact')
  (await import('../../dist/preact/index.es.js')).renderImporter(
    container,
    props
  );
else if (runtime === 'bundled')
  (await import('../../dist/bundled/index.es.js')).renderImporter(
    container,
    props
  );
else {
  function Host() {
    const [, setTick] = React.useState(0);
    window.rerenderHost = () => setTick((value) => value + 1);
    return React.createElement(Importer, {
      ...props,
      customSuggestedMapper: options.has('rerenderUpload')
        ? async (definitions, headers) => {
            window.suggestionAttempts++;
            setTick((value) => value + 1);
            await new Promise((resolve) => setTimeout(resolve, 20));
            return definitions.flatMap((sheet) =>
              sheet.columns
                .filter(
                  (column) =>
                    headers.includes(column.id) &&
                    !['calculated', 'reference'].includes(column.type)
                )
                .map((column) => ({
                  sheetId: sheet.id,
                  sheetColumnId: column.id,
                  csvColumnName: column.id,
                }))
            );
          }
        : undefined,
      onDataColumnsMapped: async (data) => {
        window.preparationAttempts++;
        setTick((value) => value + 1);
        if (options.has('preparationError') && window.preparationAttempts === 1)
          throw new Error('Synthetic mapping failure');
        await new Promise((resolve) => setTimeout(resolve, 20));
        return data;
      },
    });
  }
  createRoot(container).render(
    options.has('rerenderMapping') || options.has('rerenderUpload')
      ? React.createElement(Host)
      : React.createElement(Importer, props)
  );
}
