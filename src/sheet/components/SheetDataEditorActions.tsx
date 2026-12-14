import { useState } from 'preact/hooks';
import {
  ButtonGroup,
  ButtonGroupDefinition,
  ConfirmationModal,
  Input,
  Select,
  Tooltip,
} from '@/components';
import { downloadSheetAsCsv } from '@/utils';
import {
  TrashIcon,
  PlusIcon,
  ArrowDownTrayIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { useTranslations } from '@/i18';
import {
  RemoveRowsPayload,
  EnumLabelDict,
  SheetDefinition,
  SheetRow,
  SheetViewMode,
} from '@/types';
import { ValidationIndex } from '../utils';
import { useImporterDefinition } from '@/importer/hooks';

interface Props {
  sheetDefinition: SheetDefinition;
  rowData: SheetRow[];
  selectedRows: SheetRow[];
  setSelectedRows: (rows: SheetRow[]) => void;
  viewMode: SheetViewMode;
  setViewMode: (mode: SheetViewMode) => void;
  searchPhrase: string;
  setSearchPhrase: (searchPhrase: string) => void;
  errorColumnFilter: string | null;
  setErrorColumnFilter: (mode: string | null) => void;
  removeRows: (payload: RemoveRowsPayload) => void;
  addEmptyRow: () => void;
  validationIndex: ValidationIndex;
  rowValidationSummary: Record<SheetViewMode, number>;
  resetState: () => void;
  enumLabelDict: EnumLabelDict;
}

export default function SheetDataEditorActions({
  sheetDefinition,
  rowData,
  selectedRows,
  setSelectedRows,
  viewMode,
  setViewMode,
  searchPhrase,
  setSearchPhrase,
  errorColumnFilter,
  setErrorColumnFilter,
  removeRows,
  addEmptyRow,
  validationIndex,
  rowValidationSummary,
  resetState,
  enumLabelDict,
}: Props) {
  const { csvDownloadMode } = useImporterDefinition();
  const { t } = useTranslations();

  const [removeConfirmationModalOpen, setRemoveConfirmationModalOpen] =
    useState(false);
  const [resetConfirmationModalOpen, setResetConfirmationModalOpen] =
    useState(false);

  function errorFilterOption(columnId: string) {
    const column = sheetDefinition.columns.find((item) => item.id === columnId);
    return {
      label: `${column?.label || columnId} (${validationIndex.byColumn.get(columnId)?.size ?? 0})`,
      value: columnId,
    };
  }
  const filterByErrorOptions = [...validationIndex.byColumn.keys()].map(
    errorFilterOption
  );

  if (
    errorColumnFilter != null &&
    filterByErrorOptions.find((option) => option.value === errorColumnFilter) ==
      null
  ) {
    filterByErrorOptions.push(errorFilterOption(errorColumnFilter));
  }

  const viewModeButtons: ButtonGroupDefinition[] = [
    {
      value: 'all',
      label: t('sheet.all') + ` (${rowValidationSummary.all})`,
      onClick: () => {
        setSelectedRows([]);
        setViewMode('all');
      },
      variant: 'default',
    },
    {
      value: 'valid',
      label: t('sheet.valid') + ` (${rowValidationSummary.valid})`,
      onClick: () => {
        setSelectedRows([]);
        setViewMode('valid');
      },
      variant: 'default',
    },
    {
      value: 'errors',
      label: t('sheet.invalid') + ` (${rowValidationSummary.errors})`,
      onClick: () => {
        setSelectedRows([]);
        setViewMode('errors');
      },
      variant: 'danger',
    },
  ];

  function onRemoveRows() {
    removeRows({ rows: selectedRows, sheetId: sheetDefinition.id });
    setSelectedRows([]);
  }

  return (
    <div className="hello-csv-toolbar my-3 flex items-center">
      <div className="flex grow flex-wrap items-center gap-3">
        <div>
          <ButtonGroup activeButton={viewMode} buttons={viewModeButtons} />
        </div>

        <Input
          clearable
          value={searchPhrase}
          onChange={(v) => setSearchPhrase(v as string)}
          placeholder={t('sheet.search')}
          aria-label={t('sheet.search')}
          iconBuilder={(props) => <MagnifyingGlassIcon {...props} />}
        />

        <Tooltip
          tooltipText={t(
            selectedRows.length <= 0
              ? 'sheet.removeRowsTooltipNoRowsSelected'
              : 'sheet.removeRowsTooltip'
          )}
        >
          <button
            type="button"
            className="hello-csv-icon-button"
            disabled={selectedRows.length === 0}
            aria-label={t('sheet.removeRowsTooltip')}
            onClick={() => setRemoveConfirmationModalOpen(true)}
          >
            <TrashIcon aria-hidden="true" className="size-5" />
          </button>
        </Tooltip>
        <Tooltip tooltipText={t('sheet.addRowsTooltip')}>
          <button
            type="button"
            className="hello-csv-icon-button"
            aria-label={t('sheet.addRowsTooltip')}
            onClick={addEmptyRow}
          >
            <PlusIcon aria-hidden="true" className="size-5" />
          </button>
        </Tooltip>
        <Tooltip tooltipText={t('sheet.downloadSheetTooltip')}>
          <button
            type="button"
            className="hello-csv-icon-button"
            disabled={rowData.length === 0}
            aria-label={t('sheet.downloadSheetTooltip')}
            onClick={() =>
              downloadSheetAsCsv(
                sheetDefinition,
                rowData,
                enumLabelDict,
                csvDownloadMode
              )
            }
          >
            <ArrowDownTrayIcon aria-hidden="true" className="size-5" />
          </button>
        </Tooltip>

        <Select
          clearable
          displayPlaceholderWhenSelected
          placeholder={t('sheet.filterByError')}
          classes="min-w-48"
          options={filterByErrorOptions}
          value={errorColumnFilter}
          onChange={(value) => setErrorColumnFilter(value as string)}
        />

        <ConfirmationModal
          open={removeConfirmationModalOpen}
          setOpen={setRemoveConfirmationModalOpen}
          onConfirm={onRemoveRows}
          title={t('sheet.removeConfirmationModalTitle')}
          confirmationText={t('sheet.removeConfirmationModalConfirmationText')}
          subTitle={t('sheet.removeConfirmationModalSubTitle', {
            rowsCount: selectedRows.length,
          })}
          variant="danger"
        />
      </div>

      <ConfirmationModal
        open={resetConfirmationModalOpen}
        setOpen={setResetConfirmationModalOpen}
        onConfirm={resetState}
        title={t('sheet.resetConfirmationModalTitle')}
        confirmationText={t('sheet.resetConfirmationModalConfirmationText')}
        subTitle={t('sheet.resetConfirmationModalSubTitle')}
        variant="danger"
      />
    </div>
  );
}
