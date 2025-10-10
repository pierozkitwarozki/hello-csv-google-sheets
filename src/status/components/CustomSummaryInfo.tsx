import { DocumentTextIcon } from '@heroicons/react/24/outline';
import {
  CheckIcon,
  XMarkIcon,
} from '@heroicons/react/16/solid';
import { Button } from '@/components';
import { useTranslations } from '@/i18';
import { useImporterState } from '@/importer/reducer';
import { downloadBlobAsFile } from '@/utils';
import { CustomSummaryData } from '@/types';

interface Props {
    customSummary: CustomSummaryData;
}

export default function CustomSummaryInfo() {
  const {
    customSummary
  } = useImporterState();

  const renderSummary = () => {
    if (!customSummary) {
      return <div className="text-sm text-gray-500">Custom summary not found</div>;
    }

    if (customSummary.create) {
      return <CreateImportSummary customSummary={customSummary} />;
    }

    if (customSummary.update) {
      return <UpdateImportSummary customSummary={customSummary} />;
    }

    if (customSummary.createUpdate) {
      return <CreateUpdateImportSummary customSummary={customSummary} />;
    }
  }

  return (
    <div className="flex flex-row px-4 pt-3 pb-2">
      {
        renderSummary()
      }
    </div>
  );
}

export const CreateImportSummary = ({ customSummary }: Props) => {
    const { tHtml } = useTranslations();
    return <div className="flex-1 space-y-4">     
        <div>
          {
            customSummary?.create!.createdRows >= 0 && (
                <div className="flex flex-row items-center">
                    <div className="my-2 mr-5 text-center">
                    <CheckIcon className="text-hello-csv-success-light h-8 w-8" />
                    </div>
                    <div className="flex-1">
                        <div className="my-2 text-sm text-gray-500">
                            <div>
                            {tHtml('importStatus.toCreate', {
                                x: (
                                <span className="text-hello-csv-success-light font-semibold">
                                    {customSummary.create!.createdRows}
                                </span>
                                ),
                            })}
                            </div>
                        
                        </div>
                    </div>
                </div>
            )
          }
          {
            customSummary?.create!.skippedDuplicates > 0 && (
                <div className="flex flex-row items-center">
                <div className="my-2 mr-5 text-center">
                <XMarkIcon className="text-hello-csv-danger-light h-8 w-8" />
                </div>
                <div className="flex-1">
                    <div className="my-2 text-sm text-gray-500">
                        <div>
                        {tHtml('importStatus.toSkipDuplicates', {
                            x: (
                            <span className="text-hello-csv-danger-light font-semibold">
                                {customSummary.create!.skippedDuplicates}
                            </span>
                            ),
                        })}
                        </div>
                    </div>
                </div>
            </div>
            )
          }
        </div>
        <ErrorSummary customSummary={customSummary} />
      </div>
}

export const CreateUpdateImportSummary = ({ customSummary }: Props) => {
    const { tHtml } = useTranslations();
    return <div className="flex-1 space-y-4">     
        <div>
          <div className="flex flex-row items-center">
            <div className="my-2 mr-5 text-center">
              <CheckIcon className="text-hello-csv-success-light h-8 w-8" />
            </div>
            <div className="flex-1">
              {customSummary?.createUpdate && (
                <div className="my-2 text-sm text-gray-500">
                  {customSummary.createUpdate.createdRows >= 0 && (
                    <div>
                      {tHtml('importStatus.toCreate', {
                        x: (
                          <span className="text-hello-csv-success-light font-semibold">
                            {customSummary.createUpdate.createdRows}
                          </span>
                        ),
                      })}
                    </div>
                  )}
                  {customSummary.createUpdate.updatedRows >= 0 && (
                    <div>
                      {tHtml('importStatus.toUpdate', {
                        x: (
                          <span className="text-hello-csv-success-light font-semibold">
                            {customSummary.createUpdate.updatedRows}
                          </span>
                        ),
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <ErrorSummary customSummary={customSummary} />
      </div>
}

export const UpdateImportSummary = ({ customSummary }: Props) => {
    const { tHtml } = useTranslations();
    return <div className="flex-1 space-y-4">     
        <div>
          {
            customSummary?.update!.updatedRows >= 0 && (<div className="flex flex-row items-center">
            <div className="my-2 mr-5 text-center">
              <CheckIcon className="text-hello-csv-success-light h-8 w-8" />
            </div>
            <div className="flex-1">
                <div className="my-2 text-sm text-gray-500">  
                    <div>
                      {tHtml('importStatus.toUpdate', {
                        x: (
                          <span className="text-hello-csv-success-light font-semibold">
                            {customSummary.update!.updatedRows}
                          </span>
                        ),
                      })}
                    </div>
                </div>        
            </div>
          </div>)
          }
          {
            customSummary?.update!.skippedNotFound > 0 && (<div className="flex flex-row items-center">
            <div className="my-2 mr-5 text-center">
              <XMarkIcon className="text-hello-csv-danger-light h-8 w-8" />
            </div>
            <div className="flex-1">    
                <div className="my-2 text-sm text-gray-500">
                    <div>
                      {tHtml('importStatus.toSkipNotFound', {
                        x: (
                          <span className="text-hello-csv-danger-light font-semibold">
                            {customSummary.update!.skippedNotFound}
                          </span>
                        ),
                      })}
                    </div>
                </div>
            </div>
          </div>)
          }
        </div>
        <ErrorSummary customSummary={customSummary} />
      </div>
}

const ErrorSummary = ({ customSummary }: Props) => {
    const { t } = useTranslations();
    return (<>
    {
        customSummary?.invalidRowsFile && (
        <>
            <div className="border-b border-gray-200 pb-2"></div>
            <div className="flex flex-row items-center">
                <div className="flex flex-row">
                    <div className="my-2 mr-5 text-center">
                        <DocumentTextIcon className="text-hello-csv-primary h-8 w-8" />
                    </div>
                    <div className="flex-1">
                        <div className="my-2 text-sm font-light uppercase">
                            {t('importStatus.invalidRowsFileInformation')}
                        </div>
                        <div className="mt-5">
                            <Button
                            variant="tertiary"
                            outline
                            onClick={() =>
                                downloadBlobAsFile(
                                customSummary!.invalidRowsFile!,
                                'error_report.csv'
                                )
                            }
                            >
                            {t('importStatus.downloadInvalidRows')}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )}
    </>)
}