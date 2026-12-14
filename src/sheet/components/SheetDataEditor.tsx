import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';

import {
  SheetDefinition,
  SheetState,
  SheetRow,
  SheetViewMode,
  EnumLabelDict,
  CellChangedPayload,
  ImporterOutputFieldType,
  ImporterValidationError,
  RemoveRowsPayload,
} from '@/types';
import SheetDataEditorTable from './SheetDataEditorTable';
import SheetDataEditorHeader from './SheetDataEditorHeader';
import SheetDataEditorActions from './SheetDataEditorActions';
import { filterSheetRows, indexValidationErrors } from '../utils';
import { useImporterState } from '@/importer/reducer';

interface Props {
  sheetDefinition: SheetDefinition;
  data: SheetState;
  sheetValidationErrors: ImporterValidationError[];
  setRowData: (payload: CellChangedPayload) => void;
  removeRows: (payload: RemoveRowsPayload) => void;
  addEmptyRow: () => void;
  resetState: () => void;
  enumLabelDict: EnumLabelDict;
}

export default function SheetDataEditor({
  sheetDefinition,
  data,
  sheetValidationErrors,
  setRowData,
  removeRows,
  addEmptyRow,
  resetState,
  enumLabelDict,
}: Props) {
  const { sheetData: allData } = useImporterState();

  const [selectedRows, setSelectedRows] = useState<SheetRow[]>([]);
  const [viewMode, setViewMode] = useState<SheetViewMode>('all');
  const [searchPhrase, setSearchPhrase] = useState('');
  const [errorColumnFilter, setErrorColumnFilter] = useState<string | null>(
    null
  );

  useEffect(() => {
    setSelectedRows([]); // On changing sheets
    setViewMode('all');
  }, [sheetDefinition]);

  const validationIndex = useMemo(
    () => indexValidationErrors(sheetValidationErrors),
    [sheetValidationErrors]
  );
  const rowIndices = useMemo(
    () => new Map(data.rows.map((row, index) => [row, index])),
    [data.rows]
  );
  const rowData = useMemo(
    () =>
      filterSheetRows(
        data.rows,
        viewMode,
        validationIndex,
        errorColumnFilter,
        searchPhrase
      ),
    [data.rows, viewMode, validationIndex, errorColumnFilter, searchPhrase]
  );
  const rowValidationSummary = {
    all: data.rows.length,
    valid: data.rows.length - validationIndex.byRow.size,
    errors: validationIndex.byRow.size,
  };

  const columns = useMemo<ColumnDef<SheetRow>[]>(
    () =>
      sheetDefinition.columns.map((column) => ({
        id: column.id,
        accessorFn: (row) => row[column.id],
        header: () => <SheetDataEditorHeader column={column} />,
        sortUndefined: 'last',
        sortingFn: 'auto',
      })),
    [sheetDefinition]
  );

  const table = useReactTable<SheetRow>({
    data: rowData,
    columns,
    getRowId: (row, index) => String(rowIndices.get(row) ?? index),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  function onCellValueChanged(
    rowIndex: number,
    columnId: string,
    value: ImporterOutputFieldType
  ) {
    const rowValue = { ...data.rows[rowIndex] };
    rowValue[columnId] = value;

    setRowData({
      sheetId: sheetDefinition.id,
      value: rowValue,
      rowIndex,
    });
  }

  return (
    <div className="hello-csv-editor flex h-full min-h-0 flex-col">
      <div className="flex-none">
        <SheetDataEditorActions
          sheetDefinition={sheetDefinition}
          rowData={rowData}
          selectedRows={selectedRows}
          setSelectedRows={setSelectedRows}
          viewMode={viewMode}
          setViewMode={setViewMode}
          searchPhrase={searchPhrase}
          setSearchPhrase={setSearchPhrase}
          errorColumnFilter={errorColumnFilter}
          setErrorColumnFilter={setErrorColumnFilter}
          removeRows={removeRows}
          addEmptyRow={addEmptyRow}
          validationIndex={validationIndex}
          rowValidationSummary={rowValidationSummary}
          resetState={resetState}
          enumLabelDict={enumLabelDict}
        />
      </div>

      <SheetDataEditorTable
        table={table}
        sheetDefinition={sheetDefinition}
        visibleData={rowData}
        allData={allData}
        validationIndex={validationIndex}
        rowIndices={rowIndices}
        onCellValueChanged={onCellValueChanged}
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        enumLabelDict={enumLabelDict}
      />
    </div>
  );
}
