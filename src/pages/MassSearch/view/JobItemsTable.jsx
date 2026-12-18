import { observer } from "mobx-react-lite"
import { Tooltip } from "@material-tailwind/react"
import { twMerge } from "tailwind-merge"
import IconButton from "../../../components/Buttons/IconButton.jsx"
import { TABLE, TABLE_WRAP, TD, TD_EMPTY, TH, TR } from "../../../components/Table/tableStyles.js"

const ITEM_STATUS = {
    pending: { icon: "fa-regular fa-clock text-gray-500", label: "Очікує" },
    done: { icon: "fa-solid fa-circle-check text-green-600 dark:text-green-400", label: "Готово" },
    failed: { icon: "fa-solid fa-triangle-exclamation text-red-600 dark:text-red-400", label: "Помилка" },
}

const RESULT_COLUMNS = [
    { key: "dataset_name", label: "Датасет", nowrap: true },
    { key: "captions", label: "Назва" },
    { key: "identifiers", label: "Ідентифікатори" },
    { key: "matched_field", label: "Збіг за полем", nowrap: true, muted: true },
    { key: "matched_term", label: "Збіг за значенням", nowrap: true, muted: true },
    { key: "weight", label: "Вага" },
    { key: "state_caption", label: "Стан проєкту", nowrap: true },
    { key: "initiator_caption", label: "Ініціатор", nowrap: true },
    { key: "documents_caption", label: "Прив'язані документи" },
    { key: "decree", label: "Указ" },
    { key: "other", label: "Додаткові дані джерела", preLine: true },
]

const ItemResults = ({ results }) => {
    if (!results.length) {
        return <p className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">Нічого не знайдено.</p>
    }
    return (
        <table className={TABLE}>
            <thead>
                <tr>
                    {RESULT_COLUMNS.map((col) => (
                        <th key={col.key} className={twMerge(TH, "static whitespace-nowrap bg-gray-50 font-medium dark:bg-neutral-900/60")}>
                            {col.label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {results.map((r, index) => (
                    <tr key={`${r.datasetId}-${r.id}-${index}`}>
                        {RESULT_COLUMNS.map((col) => (
                            <td key={col.key}
                                className={twMerge(TD, col.nowrap && "whitespace-nowrap", col.preLine && "whitespace-pre-line",
                                    col.muted && "text-gray-600 dark:text-gray-400")}>
                                {col.key === "weight" ? r.weight : (r[col.key] || "—")}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    )
}

const ItemRow = observer(({ vm, item }) => {
    const expanded = vm.isExpanded(item.id)
    const processing = vm.isProcessing(item)
    const status = ITEM_STATUS[item.status]
    const resultsCount = item.results?.length || 0
    const isRetrying = vm.retryingItemId === item.id

    return (
        <>
            <tr className={twMerge(TR, processing && "bg-amber-50 dark:bg-amber-900/20")}>
                <td className={twMerge(TD, "whitespace-nowrap py-2 text-gray-600 dark:text-gray-400")}>
                    {item.row}
                    {processing &&
                        <i className="fa-solid fa-spinner ml-1.5 animate-spin text-amber-600" title="Опрацьовується" aria-hidden="true"></i>
                    }
                </td>
                <td className={twMerge(TD, "py-2")}>{item.entity_type || "—"}</td>
                <td className={twMerge(TD, "py-2 text-sm text-gray-800 dark:text-gray-200")}>
                    {item.name_ukrainian || item.name_russian || item.name_latin || "—"}
                </td>
                <td className={twMerge(TD, "py-2")}>
                    {status
                        ? <i className={status.icon} title={status.label} aria-label={status.label}></i>
                        : item.status}
                </td>
                <td className={twMerge(TD, "py-2")}>
                    {item.status === "done" && (resultsCount > 0 ? (
                        <button type="button" onClick={() => vm.toggleExpanded(item.id)} aria-expanded={expanded}
                                className="inline-flex items-center gap-1 font-medium text-blue-600 transition hover:underline dark:text-blue-400">
                            {resultsCount}
                            <i className={`fa-solid ${expanded ? "fa-chevron-up" : "fa-chevron-down"} text-[10px]`} aria-hidden="true"></i>
                        </button>
                    ) : (
                        <span className="text-gray-600 dark:text-gray-400">0</span>
                    ))}
                    {item.status === "failed" &&
                        <span className="text-red-600 dark:text-red-400" title={item.error}>{item.error || "помилка"}</span>
                    }
                    {item.status === "pending" && <span className="text-gray-500">—</span>}
                </td>
                <td className={twMerge(TD, "py-1.5")}>
                    {(item.status === "done" || item.status === "failed") &&
                        <Tooltip content="Перезапустити пошук для цього рядка">
                            <IconButton size="xs" variant="text" color="secondary"
                                        aria-label={`Перезапустити пошук для рядка ${item.row}`}
                                        disabled={vm.isRunning || isRetrying}
                                        onClick={() => vm.retryItem(item.id)}>
                                <i className={`fa-solid fa-rotate-right ${isRetrying ? "animate-spin" : ""}`} aria-hidden="true"></i>
                            </IconButton>
                        </Tooltip>
                    }
                </td>
            </tr>
            {expanded && item.status === "done" &&
                <tr>
                    <td colSpan={6} className="border-b border-gray-200 bg-gray-50 p-0 dark:border-neutral-700 dark:bg-neutral-900/50">
                        <div className="overflow-x-auto">
                            <ItemResults results={item.results || []}/>
                        </div>
                    </td>
                </tr>
            }
        </>
    )
})

/** Рядки завдання з результатами пошуку. vm — MassSearchJobViewModel. */
const JobItemsTable = ({ vm }) => (
    <div className={TABLE_WRAP}>
        <table className={TABLE}>
            <thead>
                <tr>
                    <th className={twMerge(TH, "w-16")}>Рядок</th>
                    <th className={twMerge(TH, "w-20")}>Фіз./Юр.</th>
                    <th className={TH}>Назва</th>
                    <th className={twMerge(TH, "w-16")}>Статус</th>
                    <th className={twMerge(TH, "w-32")}>Знайдено</th>
                    <th className={twMerge(TH, "w-12")}><span className="sr-only">Дії</span></th>
                </tr>
            </thead>
            <tbody>
                {vm.items.length === 0 &&
                    <tr><td colSpan={6} className={TD_EMPTY}>Завдання не містить рядків</td></tr>
                }
                {vm.items.map((item) => <ItemRow key={item.id} vm={vm} item={item}/>)}
            </tbody>
        </table>
    </div>
)

export default observer(JobItemsTable)
