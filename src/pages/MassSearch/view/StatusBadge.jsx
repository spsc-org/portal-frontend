const STATUS = {
    draft: { label: "Не запускався", color: "bg-gray-100 text-gray-700 dark:bg-neutral-700 dark:text-gray-300" },
    queued: { label: "У черзі", color: "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
    running: { label: "Виконується", color: "bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
    completed: { label: "Завершено", color: "bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
    completed_with_errors: { label: "Завершено з помилками", color: "bg-orange-50 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300" },
    failed: { label: "Помилка", color: "bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
    cancelled: { label: "Зупинено", color: "bg-gray-100 text-gray-700 dark:bg-neutral-700 dark:text-gray-300" },
}

/** Статус завдання масового пошуку (MassSearchJob.status). */
const StatusBadge = ({ status }) => {
    const meta = STATUS[status] || { label: status || "—", color: STATUS.draft.color }
    return (
        <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${meta.color}`}>
            {meta.label}
        </span>
    )
}

export default StatusBadge
