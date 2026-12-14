import { flexRender, Table } from '@tanstack/react-table';
import { defaultRangeExtractor, useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Fragment } from 'preact';
import SheetDataEditorCell from './SheetDataEditorCell';
import { EnumLabelDict, SheetDefinition, SheetRow, SheetState } from '../types';
import { ImporterOutputFieldType, TranslationKey } from '../../types';
import { Checkbox } from '../../components';
import { useTranslations } from '../../i18';
import { ValidationIndex } from '../utils';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/20/solid';

interface Props {
  table: Table<SheetRow>;
  sheetDefinition: SheetDefinition;
  visibleData: SheetRow[];
  allData: SheetState[];
  validationIndex: ValidationIndex;
  rowIndices: Map<SheetRow, number>;
  onCellValueChanged: (
    rowIndex: number,
    columnId: string,
    value: ImporterOutputFieldType
  ) => void;
  selectedRows: SheetRow[];
  setSelectedRows: (rows: SheetRow[]) => void;
  enumLabelDict: EnumLabelDict;
}

export default function SheetDataEditorTable({
  table,
  sheetDefinition,
  visibleData,
  allData,
  validationIndex,
  rowIndices,
  onCellValueChanged,
  selectedRows,
  setSelectedRows,
  enumLabelDict,
}: Props) {
  const { t } = useTranslations();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [focusedRowId, setFocusedRowId] = useState<string | null>(null);
  const pendingFocus = useRef<{ row: number; column: number } | null>(null);
  const rows = table.getRowModel().rows;
  const focusedIndex = rows.findIndex((row) => row.id === focusedRowId);
  const selected = useMemo(() => new Set(selectedRows), [selectedRows]);
  const columns = useMemo(
    () => new Map(sheetDefinition.columns.map((column) => [column.id, column])),
    [sheetDefinition]
  );
  const virtualizer = useVirtualizer<HTMLDivElement, HTMLTableRowElement>({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    getItemKey: (index) => rows[index].id,
    overscan: 5,
    useFlushSync: false,
    rangeExtractor: (range) => {
      const indices = defaultRangeExtractor(range);
      if (focusedIndex >= 0 && !indices.includes(focusedIndex)) {
        indices.push(focusedIndex);
        indices.sort((a, b) => a - b);
      }
      return indices;
    },
  });
  const items = virtualizer.getVirtualItems();

  useEffect(() => {
    if (!pendingFocus.current) return;
    const { row, column } = pendingFocus.current;
    const target = scrollRef.current?.querySelector<HTMLElement>(
      `[data-row-position="${row}"] [data-column-position="${column}"]`
    );
    if (target) {
      pendingFocus.current = null;
      focusCell(target);
    }
  });

  const selectAllChecked =
    visibleData.length > 0 && visibleData.every((row) => selected.has(row));
  function toggleSelectAll() {
    setSelectedRows(selectAllChecked ? [] : visibleData);
  }
  function toggleRowSelection(row: SheetRow) {
    setSelectedRows(
      selected.has(row)
        ? selectedRows.filter((item) => item !== row)
        : [...selectedRows, row]
    );
  }

  function focusCell(target: HTMLElement) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function moveFocus(row: number, column: number) {
    if (row < 0 || row >= rows.length) return;
    const target = scrollRef.current?.querySelector<HTMLElement>(
      `[data-row-position="${row}"] [data-column-position="${column}"]`
    );
    virtualizer.scrollToIndex(row, { align: 'auto' });
    if (target) focusCell(target);
    else pendingFocus.current = { row, column };
    setFocusedRowId(rows[row].id);
  }

  return (
    <div
      ref={scrollRef}
      className="hello-csv-table-scroll"
      onKeyDown={(event) => {
        const target = event.target as HTMLElement;
        const cell = target.closest<HTMLElement>('[data-column-position]');
        const row = target.closest<HTMLElement>('[data-row-position]');
        if (
          !cell ||
          !row ||
          target.matches('input:not([type="checkbox"]), [role="combobox"]')
        )
          return;
        const rowIndex = Number(row.dataset.rowPosition);
        const column = Number(cell.dataset.columnPosition);
        let nextRow = rowIndex;
        let nextColumn = column;
        if (event.key === 'ArrowDown') nextRow++;
        else if (event.key === 'ArrowUp') nextRow--;
        else if (event.key === 'ArrowRight')
          nextColumn = Math.min(sheetDefinition.columns.length, column + 1);
        else if (event.key === 'ArrowLeft')
          nextColumn = Math.max(0, column - 1);
        else if (event.key === 'Home' && event.ctrlKey) {
          nextRow = 0;
          nextColumn = 0;
        } else if (event.key === 'End' && event.ctrlKey) {
          nextRow = rows.length - 1;
          nextColumn = sheetDefinition.columns.length;
        } else if (
          event.key === 'Tab' &&
          !event.shiftKey &&
          column === sheetDefinition.columns.length &&
          rowIndex < rows.length - 1
        ) {
          nextRow++;
          nextColumn = 0;
        } else if (
          event.key === 'Tab' &&
          event.shiftKey &&
          column === 0 &&
          rowIndex > 0
        ) {
          nextRow--;
          nextColumn = sheetDefinition.columns.length;
        } else return;
        event.preventDefault();
        moveFocus(nextRow, nextColumn);
      }}
    >
      <table className="hello-csv-data-table" aria-rowcount={rows.length + 1}>
        <colgroup>
          <col style={{ width: 76 }} />
          {sheetDefinition.columns.map((column) => (
            <col key={column.id} style={{ width: 200 }} />
          ))}
        </colgroup>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} aria-rowindex={1}>
              <th scope="col">
                <Checkbox
                  checked={selectAllChecked}
                  setChecked={toggleSelectAll}
                  aria-label={t('sheet.all')}
                />
              </th>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  aria-sort={
                    header.column.getIsSorted() === 'asc'
                      ? 'ascending'
                      : header.column.getIsSorted() === 'desc'
                        ? 'descending'
                        : 'none'
                  }
                >
                  <button
                    type="button"
                    className="hello-csv-sort"
                    disabled={!header.column.getCanSort()}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <span>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </span>
                    {header.column.getIsSorted() === 'asc' && (
                      <ChevronUpIcon aria-hidden="true" className="size-4" />
                    )}
                    {header.column.getIsSorted() === 'desc' && (
                      <ChevronDownIcon aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {items.map((item, itemIndex) => {
            const row = rows[item.index];
            const sourceIndex = rowIndices.get(row.original)!;
            const gap = item.start - (items[itemIndex - 1]?.end ?? 0);
            return (
              <Fragment key={row.id}>
                {gap > 0 && (
                  <tr aria-hidden="true">
                    <td
                      colSpan={sheetDefinition.columns.length + 1}
                      style={{ height: gap, padding: 0, border: 0 }}
                    />
                  </tr>
                )}
                <tr
                  ref={virtualizer.measureElement}
                  data-index={item.index}
                  data-row-position={item.index}
                  aria-rowindex={item.index + 2}
                  onFocusCapture={() => setFocusedRowId(row.id)}
                  onBlur={(event) => {
                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget as Node | null
                      )
                    )
                      queueMicrotask(() =>
                        setFocusedRowId((current) =>
                          current === row.id ? null : current
                        )
                      );
                  }}
                >
                  <td className="hello-csv-row-number">
                    <Checkbox
                      checked={selected.has(row.original)}
                      setChecked={() => toggleRowSelection(row.original)}
                      label={String(sourceIndex + 1)}
                      inputAttributes={{ 'data-column-position': 0 }}
                    />
                  </td>
                  {row.getVisibleCells().map((cell, columnIndex) => {
                    const columnId = cell.column.id;
                    const errors =
                      validationIndex.byRow.get(sourceIndex)?.get(columnId) ??
                      [];
                    return (
                      <td key={cell.id}>
                        <SheetDataEditorCell
                          rowId={String(sourceIndex)}
                          columnPosition={columnIndex + 1}
                          columnDefinition={columns.get(columnId)!}
                          allData={allData}
                          value={cell.getValue() as ImporterOutputFieldType}
                          onUpdated={(value) =>
                            onCellValueChanged(sourceIndex, columnId, value)
                          }
                          clearRowsSelection={() => setSelectedRows([])}
                          errorsText={errors
                            .map((error) => t(error.message as TranslationKey))
                            .join(', ')}
                          enumLabelDict={enumLabelDict}
                        />
                      </td>
                    );
                  })}
                </tr>
              </Fragment>
            );
          })}
          {virtualizer.getTotalSize() - (items[items.length - 1]?.end ?? 0) >
            0 && (
            <tr aria-hidden="true">
              <td
                colSpan={sheetDefinition.columns.length + 1}
                style={{
                  height:
                    virtualizer.getTotalSize() -
                    (items[items.length - 1]?.end ?? 0),
                  padding: 0,
                  border: 0,
                }}
              />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
