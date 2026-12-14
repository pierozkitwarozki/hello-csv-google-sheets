import { describe, expect, it } from 'vitest';
import {
  filterSheetRows,
  indexValidationErrors,
  isColumnReadOnly,
} from './utils';
import { hasData } from '../utils/functional';

const rows = [
  { name: 'Same', amount: 1 },
  { name: 'Same', amount: 1 },
  { name: 'Other', amount: 3 },
];
const errors = [
  { sheetId: 'sheet', rowIndex: 1, columnId: 'name', message: 'required' },
  { sheetId: 'sheet', rowIndex: 1, columnId: 'name', message: 'unique' },
  { sheetId: 'sheet', rowIndex: 1, columnId: 'amount', message: 'invalid' },
];

describe('preview filtering', () => {
  it('keeps identical rows distinct and returns original row references', () => {
    const index = indexValidationErrors(errors);
    expect(filterSheetRows(rows, 'errors', index, null, '')).toEqual([rows[1]]);
    expect(filterSheetRows(rows, 'errors', index, null, '')[0]).toBe(rows[1]);
    expect(filterSheetRows(rows, 'valid', index, null, '')).toEqual([
      rows[0],
      rows[2],
    ]);
    expect(index.byRow.size).toBe(1);
    expect(index.byRow.get(1)?.get('name')).toHaveLength(2);
    expect(index.byColumn.get('name')?.size).toBe(1);
  });
  it('combines error column, validity and normalized search over all rows', () => {
    const index = indexValidationErrors(errors);
    expect(filterSheetRows(rows, 'all', index, 'amount', ' SAME ')).toEqual([
      rows[1],
    ]);
    expect(filterSheetRows(rows, 'valid', index, 'amount', '')).toEqual([]);
    expect(filterSheetRows(rows, 'all', index, null, 'other')).toEqual([
      rows[2],
    ]);
    expect(filterSheetRows(rows, 'all', index, 'missing', '')).toEqual([]);
  });
  it.each([500, 600, 1000, 3000, 5000])(
    'does not truncate %i rows',
    (count) => {
      const data = Array.from({ length: count }, (_, n) => ({
        name: `invoice-${n}`,
      }));
      const output = filterSheetRows(
        data,
        'all',
        indexValidationErrors([]),
        null,
        ''
      );
      expect(output).toHaveLength(count);
      expect(output[count - 1]).toBe(data[count - 1]);
    }
  );
  it('preserves read-only and calculated field rules', () => {
    expect(isColumnReadOnly({ id: 'a', label: 'A', type: 'string' })).toBe(
      false
    );
    expect(
      isColumnReadOnly({
        id: 'a',
        label: 'A',
        type: 'string',
        isReadOnly: true,
      })
    ).toBe(true);
    expect(
      isColumnReadOnly({
        id: 'a',
        label: 'A',
        type: 'calculated',
        typeArguments: { getValue: () => 0 },
      })
    ).toBe(true);
  });
  it('preserves the existing definition of a nonempty row', () => {
    expect(hasData({})).toBe(false);
    expect(hasData({ rowIndex: 1 })).toBe(false);
    expect(hasData({ value: undefined })).toBe(true);
    expect(hasData({ value: '' })).toBe(true);
    expect(hasData({ rowIndex: 1, value: 0 })).toBe(true);
  });
});
