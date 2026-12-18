import { observer } from "mobx-react-lite"
import { twMerge } from "tailwind-merge"
import { useViewModel } from "../../../shared/mvvm/useViewModel.js"
import { TrainingImportViewModel } from "../viewmodel/TrainingsViewModels.js"
import { TRAININGS_IMPORT_TEMPLATE_URL } from "../model/trainingApi.js"
import { Modal, ModalBody, ModalFooter, ModalHeader } from "../../../components/Modal/Modal.jsx"
import Button from "../../../components/Buttons/Button.jsx"
import LoadingButton from "../../../components/Buttons/LoadingButton.jsx"
import SingleSelect from "../../../components/fields/SingleSelect.jsx"
import { TABLE, TABLE_WRAP, TD, TH, TR } from "../../../components/Table/tableStyles.js"

const STATUS = {
    create: { label: "Новий", className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200" },
    update: { label: "Оновлення", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200" },
    unchanged: { label: "Без змін", className: "bg-gray-100 text-gray-700 dark:bg-neutral-700 dark:text-gray-200" },
    error: { label: "Помилка", className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200" },
}

const FORMAT = { plan: "план потоків", registry: "шаблон реєстру" }

const Summary = ({ report }) => {
    const { summary } = report
    const parts = [
        ["Нових", summary.create], ["оновлень", summary.update], ["без змін", summary.unchanged], ["з помилками", summary.error],
    ].filter(([, n]) => n > 0).map(([label, n]) => `${label}: ${n}`)
    return (
        <p className="text-sm text-gray-700 dark:text-gray-300">
            {report.dry_run ? "Перевірка" : "Імпортовано"} ({FORMAT[report.format] || "файл"}, рядків: {summary.total}) — {parts.join(", ") || "немає змін"}.
            {report.dry_run && summary.error > 0 && " Рядки з помилками буде пропущено."}
        </p>
    )
}

const ReportTable = ({ rows }) => (
    <div className={twMerge(TABLE_WRAP, "max-h-80 overflow-y-auto")}>
        <table className={TABLE}>
            <thead>
                <tr>
                    <th className={twMerge(TH, "w-12")}>Рядок</th>
                    <th className={TH}>Курс</th>
                    <th className={twMerge(TH, "w-24")}>Результат</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.row} className={TR}>
                        <td className={twMerge(TD, "py-1.5 text-gray-600 dark:text-gray-400")}>{row.row}</td>
                        <td className={twMerge(TD, "py-1.5")}>
                            <div className="text-gray-800 dark:text-gray-200">
                                {row.stream_number && <span className="mr-1 font-semibold">№ {row.stream_number}</span>}
                                {row.name || "—"}
                            </div>
                            {row.messages.map((message) => (
                                <div key={message} className={`text-xs ${row.status === "error" ? "text-red-600 dark:text-red-400" : "text-amber-700 dark:text-amber-400"}`}>
                                    {message}
                                </div>
                            ))}
                        </td>
                        <td className={twMerge(TD, "py-1.5")}>
                            <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${STATUS[row.status]?.className}`}>
                                {STATUS[row.status]?.label}
                            </span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
)

const TrainingImportModalInner = observer(({ registry, onClose }) => {
    const vm = useViewModel((deps) => new TrainingImportViewModel({ ...deps, registry }))
    const { report } = vm

    return (
        <Modal data-i-doc="modal:staff-trainings-import" open onClose={onClose} size="lg">
            <ModalHeader title="Імпорт курсів з Excel"/>
            <ModalBody className="flex flex-col gap-3">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                    Підходить план потоків (колонки «№з/п», «Найменування потоку», «Тривалість та форма навчання»,
                    «Кількість осіб») або{" "}
                    <a href={TRAININGS_IMPORT_TEMPLATE_URL} className="font-medium text-blue-700 hover:underline dark:text-blue-400">
                        <i className="fa-regular fa-file-arrow-down mr-1" aria-hidden="true"></i>шаблон реєстру
                    </a>
                    {" "}(той самий формат, що й експорт). Курс з тим самим № потоку не дублюється, а доповнюється.
                </p>
                <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-0.5 text-sm text-gray-600 dark:text-gray-400">
                        Файл (.xlsx, .xls)
                        <input type="file" accept=".xlsx,.xls"
                               onChange={(e) => vm.setFile(e.target.files?.[0])}
                               className="h-9 w-full rounded-md border border-gray-200 bg-white px-2 py-1 text-sm text-gray-700 file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-gray-100 file:px-2 file:py-0.5 file:text-gray-700 dark:border-neutral-600 dark:bg-neutral-900 dark:text-gray-300 dark:file:bg-neutral-700 dark:file:text-gray-200"/>
                    </label>
                    <SingleSelect
                        id="training-import-place"
                        label="Місце проведення для рядків без нього"
                        closeMenuOnSelect
                        options={vm.companies}
                        value={vm.selectedCompany}
                        onChange={vm.setCompany}
                        getOptionLabel={(c) => c.name}
                    />
                </div>
                {vm.fileError && <p className="text-sm font-medium text-red-600 dark:text-red-400">{vm.fileError}</p>}
                {report && !report.error && (
                    <>
                        <Summary report={report}/>
                        <ReportTable rows={report.rows}/>
                    </>
                )}
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={onClose} disabled={vm.isPending}>
                    {vm.result ? "Закрити" : "Скасувати"}
                </Button>
                {!vm.result && (
                    vm.canImport ? (
                        <LoadingButton color="primary" onClick={vm.confirm} isLoading={vm.isPending}>
                            Імпортувати
                        </LoadingButton>
                    ) : (
                        <LoadingButton color="primary" onClick={vm.check} isLoading={vm.isPending} disabled={!vm.file}>
                            Перевірити
                        </LoadingButton>
                    )
                )}
            </ModalFooter>
        </Modal>
    )
})

/** Монтується лише відкритою — кожне відкриття починається з чистого стану. */
const TrainingImportModal = ({ open, ...props }) => (open ? <TrainingImportModalInner {...props}/> : null)

export default TrainingImportModal
