import PreparingPreview from '../../components/PreparingPreview';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Button, Error } from '@/components';
import { useTranslations } from '@/i18';
import { ColumnMapping } from '@/types';
import {
  areAllRequiredMappingsSet,
  calculateMappingExamples,
  calculateNewMappingsForCsvColumnMapingChanged,
  useMappingAvailableSelectOptions,
} from '../utils';
import HeaderMapperDataPreview from './HeaderMapperDataPreview';
import HeaderMapperSelection from './HeaderMapperSelection';
import { useImporterDefinition } from '@/importer/hooks';
import { useImporterState } from '@/importer/reducer';

interface Props {
  onMappingsChanged: (mappings: ColumnMapping[]) => void;
  onMappingsSet: () => void;
  onBack: () => void;
  isFirstStep: boolean;
  skipHeaderMapping: boolean;
}

export default function HeaderMapper({
  onMappingsChanged,
  onMappingsSet,
  onBack,
  isFirstStep,
  skipHeaderMapping,
}: Props) {
  const { columnMappings, parsedFile } = useImporterState();
  const { sheets: sheetDefinitions } = useImporterDefinition();
  const { t } = useTranslations();
  const [hoveredCsvHeader, setHoveredCsvHeader] = useState<string | null>(null);

  const currentMapping = columnMappings ?? [];
  const parsed = parsedFile!;

  const data = parsed.data;
  const csvHeaders = parsed.meta.fields!;

  const mappingSelectOptions = useMappingAvailableSelectOptions(
    sheetDefinitions,
    currentMapping
  );

  const mapingsValid = areAllRequiredMappingsSet(
    sheetDefinitions,
    currentMapping
  );

  const hoveredExamples = useMemo(() => {
    if (!hoveredCsvHeader) return [];
    return calculateMappingExamples(data, hoveredCsvHeader);
  }, [hoveredCsvHeader, data]);

  const latestOnMappingsSet = useRef(onMappingsSet);
  latestOnMappingsSet.current = onMappingsSet;
  useEffect(() => {
    if (skipHeaderMapping) {
      const timer = setTimeout(() => latestOnMappingsSet.current(), 0);
      return () => clearTimeout(timer);
    }
  }, [skipHeaderMapping]);

  if (skipHeaderMapping) return <PreparingPreview />;

  return (
    <>
      {' '}
      {!skipHeaderMapping && (
        <div className="flex h-full flex-col">
          <div className="flex-none text-2xl">
            {t('mapper.reviewAndConfirm')}
          </div>
          <div className="min-h-0 flex-auto">
            <div className="flex h-full justify-between space-x-5">
              <div className="flex flex-2 flex-col">
                <div className="my-5 flex text-sm font-light uppercase">
                  <div className="flex-1">{t('mapper.importedColumn')}</div>
                  <div className="flex-1">{t('mapper.destinationColumn')}</div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {csvHeaders.map((header, columnIndex) => {
                    const headerMapping =
                      currentMapping.find(
                        (mapping) => mapping.csvColumnName === header
                      ) ?? null;

                    return (
                      <HeaderMapperSelection
                        key={columnIndex + '_mapper_selection'}
                        csvHeader={header}
                        currentMapping={headerMapping}
                        setMapping={(headerMapping) => {
                          const newMappings =
                            calculateNewMappingsForCsvColumnMapingChanged(
                              currentMapping,
                              header,
                              headerMapping
                            );

                          onMappingsChanged(newMappings);
                        }}
                        mappingSelectionOptions={mappingSelectOptions}
                        onMouseEnter={() => {
                          setHoveredCsvHeader(header);
                        }}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="bg-hello-csv-muted hidden flex-1 overflow-y-auto sm:block">
                <HeaderMapperDataPreview
                  examples={hoveredExamples}
                  csvHeader={hoveredCsvHeader ?? ''}
                />
              </div>
            </div>
          </div>
          {!mapingsValid && (
            <div className="mt-5 flex justify-end">
              <Error>{t('mapper.mappingsNotValid')}</Error>
            </div>
          )}
          <div className="mt-auto flex-none">
            {isFirstStep ? (
              <div className="mt-5 flex justify-end">
                <Button onClick={onMappingsSet} disabled={!mapingsValid}>
                  {t('mapper.confirm')}
                </Button>
              </div>
            ) : (
              <div className="mt-5 flex justify-between">
                <Button variant="secondary" outline onClick={onBack}>
                  {t('mapper.back')}
                </Button>
                <Button onClick={onMappingsSet} disabled={!mapingsValid}>
                  {t('mapper.confirm')}
                </Button>
              </div>
            )}
            {}
          </div>
        </div>
      )}
    </>
  );
}
