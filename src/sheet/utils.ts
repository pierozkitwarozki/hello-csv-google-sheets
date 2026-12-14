import {
  isEmptyCell,
  normalizeValue,
  getLabelDict,
  getLabelDictValue,
} from '../utils';
import {
  EnumLabelDict,
  ImporterOutputFieldType,
  ImporterValidationError,
  SheetColumnDefinition,
  SheetColumnReferenceDefinition,
  SheetDefinition,
  SheetRow,
  SheetState,
  SheetViewMode,
} from '../types';

export function extractReferenceColumnPossibleValues(
  columnDefinition: SheetColumnReferenceDefinition,
  allData: SheetState[]
) {
  const referenceArguments = columnDefinition.typeArguments;
  const referenceSheetData = allData.find(
    (data) => data.sheetId === referenceArguments.sheetId
  );

  return (
    referenceSheetData?.rows
      ?.map((row) => row[referenceArguments.sheetColumnId])
      ?.filter((c) => !isEmptyCell(c))
      ?.filter((c, index, allData) => allData.indexOf(c) === index) ?? [] // Remove dupplicates
  );
}

export function findRowIndex(
  allData: SheetState[],
  sheetId: string,
  row: SheetRow
) {
  return allData.find((d) => d.sheetId === sheetId)!.rows.indexOf(row);
}

export function indexValidationErrors(errors: ImporterValidationError[]) {
  const byRow = new Map<number, Map<string, ImporterValidationError[]>>();
  const byColumn = new Map<string, Set<number>>();
  for (const error of errors) {
    let columns = byRow.get(error.rowIndex);
    if (!columns) {
      columns = new Map();
      byRow.set(error.rowIndex, columns);
    }
    const cell = columns.get(error.columnId) ?? [];
    cell.push(error);
    columns.set(error.columnId, cell);
    const rows = byColumn.get(error.columnId) ?? new Set<number>();
    rows.add(error.rowIndex);
    byColumn.set(error.columnId, rows);
  }
  return { byRow, byColumn };
}

export type ValidationIndex = ReturnType<typeof indexValidationErrors>;

export function filterSheetRows(
  rows: SheetRow[],
  viewMode: SheetViewMode,
  validationIndex: ValidationIndex,
  errorColumnFilter: string | null,
  searchPhrase: string
) {
  const search =
    searchPhrase.trim() === '' ? null : normalizeValue(searchPhrase);
  return rows.filter((row, index) => {
    const hasErrors = validationIndex.byRow.has(index);
    if (viewMode === 'errors' && !hasErrors) return false;
    if (viewMode === 'valid' && hasErrors) return false;
    if (
      errorColumnFilter != null &&
      !validationIndex.byColumn.get(errorColumnFilter)?.has(index)
    )
      return false;
    return (
      search == null ||
      Object.values(row).some((value) =>
        normalizeValue(value)?.includes(search)
      )
    );
  });
}

export function isColumnReadOnly(
  columnDefinition: SheetColumnDefinition
): boolean {
  if (columnDefinition.type === 'calculated') {
    return true;
  }

  return !!columnDefinition.isReadOnly;
}

export function getEnumLabelDict(sheetDefinitions: SheetDefinition[]) {
  return Object.fromEntries(
    sheetDefinitions.map((sheet) => [
      sheet.id,
      Object.fromEntries(
        sheet.columns
          .filter((column) => column.type === 'enum')
          .map((column) => [
            column.id,
            Object.fromEntries(
              column.typeArguments.values.map(({ label, value }) => [
                value,
                label,
              ])
            ),
          ])
      ),
    ])
  );
}

export function getCellDisplayValue(
  columnDefinition: SheetColumnDefinition,
  value: ImporterOutputFieldType,
  enumLabelDict: EnumLabelDict
) {
  const extractedValue =
    columnDefinition.type === 'enum'
      ? (columnDefinition.typeArguments.values.find((e) => e.value === value)
          ?.label ?? value)
      : columnDefinition.type === 'reference' && value != null
        ? getLabelDictValue(
            getLabelDict(columnDefinition, enumLabelDict),
            value
          )
        : value;

  const valueEmpty =
    extractedValue == null ||
    (typeof extractedValue === 'string' && extractedValue.trim() === '');

  // Use non-breaking space to keep the cell height
  return { displayValue: valueEmpty ? '\u00A0' : extractedValue, valueEmpty };
}
