import { useRef } from "react"
import { observer } from "mobx-react-lite"
import { Checkbox } from "@material-tailwind/react"
import { twMerge } from "tailwind-merge"
import { Modal, ModalBody, ModalFooter, ModalHeader } from "../../../components/Modal/Modal.jsx"
import Button from "../../../components/Buttons/Button.jsx"
import LoadingButton from "../../../components/Buttons/LoadingButton.jsx"
import { TABLE, TD, TH, TR } from "../../../components/Table/tableStyles.js"
import { useViewModel } from "../../../shared/mvvm/useViewModel.js"
import { massSearchImportTemplateUrl } from "../model/massSearchApi.js"
import { MassSearchImportViewModel } from "../viewmodel/MassSearchViewModels.js"

// Колонки превʼю — фіксований шаблон, той самий, що в "Інформування (2В)".
const COLUMNS = [
    { key: "entity_type", label: "Фіз./Юр." },
    { key: "name_ukrainian", label: "Назва (укр)" },
    { key: "name_russian", label: "Назва (рос)" },
    { key: "name_latin", label: "Назва (лат)" },
    { key: "birth_date", label: "Дата народж. (фіз)" },
    { key: "person_identifier_codes", label: "Ідент. коди (фіз)" },
    { key: "person_passports", label: "Паспорти (фіз)" },
    { key: "organization_reg_codes", label: "Реєстр. коди (юр)" },
    { key: "organization_tax_codes", label: "Податк. коди (юр)" },
]

const ImportJobModalInner = observer(({ onClose, onImported }) => {
    const vm = useViewModel((deps) => new MassSearchImportViewModel({ ...deps, onImported, onDone: onClose }))
    const fileInputRef = useRef(null)
    const { step, rows, selected, selectedRows, fileName } = vm

    const handleBack = () => {
        vm.back()
        if (fileInputRef.current) fileInputRef.current.value = ""
    }

    return (
        <Modal data-i-doc="modal:mass-search-import" open onClose={onClose} size={step === "preview" ? "xl" : "sm"}
               className="flex max-h-[90vh] flex-col">
            <ModalHeader title="Новий масовий пошук"/>
            {/* min-h-0: без нього flex-item не стискається нижче висоти таблиці й не скролиться */}
            <ModalBody className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
                {step === "pick" ? (
                    <>
                        <a href={massSearchImportTemplateUrl}
                           className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-blue-600 transition hover:text-blue-700 dark:text-blue-400">
                            <i className="fa-regular fa-file-arrow-down" aria-hidden="true"></i>
                            Завантажити заготовку Excel
                        </a>
                        <div>
                            <label htmlFor="mass-search-file" className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                                Файл (.xlsx, .xls)
                            </label>
                            <input
                                id="mass-search-file"
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls"
                                onChange={(e) => vm.pickFile(e.target.files?.[0])}
                                className="w-full rounded-md border border-gray-200 bg-white p-2 text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-gray-700 focus:border-blue-500 focus:outline-none dark:border-neutral-600 dark:bg-neutral-900 dark:text-gray-300 dark:file:bg-neutral-700 dark:file:text-gray-300 dark:focus:border-blue-400"
                            />
                        </div>
                        {vm.isPreviewPending &&
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                                <i className="fa-solid fa-spinner mr-1.5 animate-spin" aria-hidden="true"></i>Розпізнаю файл…
                            </p>
                        }
                    </>
                ) : (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-400">
                            <span>
                                <i className="fa-regular fa-file-excel mr-1.5" aria-hidden="true"></i>{fileName} — знайдено {rows.length}
                            </span>
                            <div className="flex items-center gap-3">
                                <button type="button" onClick={vm.selectAll}
                                        className="font-medium text-blue-600 transition hover:underline dark:text-blue-400">
                                    Обрати всі
                                </button>
                                <button type="button" onClick={vm.clearAll}
                                        className="font-medium text-gray-600 transition hover:underline dark:text-gray-400">
                                    Зняти всі
                                </button>
                            </div>
                        </div>
                        {rows.length === 0 &&
                            <p className="rounded-lg border border-dashed border-gray-200 py-6 text-center text-xs text-gray-600 dark:border-neutral-700 dark:text-gray-400">
                                Файл не містить жодного рядка з даними.
                            </p>
                        }
                        {rows.length > 0 &&
                            <div className="overflow-x-auto overflow-y-hidden rounded-lg border border-gray-200 dark:border-neutral-700">
                                <table className={TABLE}>
                                    <thead>
                                        <tr>
                                            <th className={twMerge(TH, "w-8")}><span className="sr-only">Обрати</span></th>
                                            <th className={TH}>Рядок</th>
                                            {COLUMNS.map((col) => (
                                                <th key={col.key} className={twMerge(TH, "whitespace-nowrap")}>{col.label}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((row, index) => (
                                            <tr key={index} className={TR}>
                                                <td className={twMerge(TD, "py-0")}>
                                                    <Checkbox checked={Boolean(selected[index])} onChange={() => vm.toggleRow(index)}
                                                              aria-label={`Рядок ${row.row}`}
                                                              containerProps={{ className: "p-1.5" }}
                                                              className="h-4 w-4 dark:border-neutral-500"/>
                                                </td>
                                                <td className={twMerge(TD, "py-2 text-gray-600 dark:text-gray-400")}>{row.row}</td>
                                                {COLUMNS.map((col) => (
                                                    <td key={col.key} className={twMerge(TD, "whitespace-nowrap py-2")}>
                                                        {row[col.key] || <span className="text-gray-500">—</span>}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        }
                    </>
                )}
            </ModalBody>
            <ModalFooter>
                {step === "preview" &&
                    <Button color="secondary" onClick={handleBack} className="mr-auto" disabled={vm.isCommitPending}>
                        <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true"></i>Інший файл
                    </Button>
                }
                <Button color="secondary" onClick={onClose} disabled={vm.isCommitPending}>
                    Скасувати
                </Button>
                {step === "preview" &&
                    <LoadingButton color="primary" isLoading={vm.isCommitPending}
                                   disabled={!selectedRows.length || vm.isCommitPending} onClick={vm.submit}>
                        Створити завдання ({selectedRows.length})
                    </LoadingButton>
                }
            </ModalFooter>
        </Modal>
    )
})

/** Монтується лише відкритою — кожне відкриття починає імпорт з нуля. */
const ImportJobModal = ({ open, ...props }) => (open ? <ImportJobModalInner {...props}/> : null)

export default ImportJobModal
