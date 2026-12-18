import { observer } from "mobx-react-lite"
import { Link } from "react-router"
import { Tooltip } from "@material-tailwind/react"
import { format } from "date-fns"
import { twMerge } from "tailwind-merge"
import IconButton from "../../../components/Buttons/IconButton.jsx"
import ConfirmModal from "../../../components/Modal/ConfirmModal.jsx"
import { TABLE, TABLE_WRAP, TD, TD_EMPTY, TH, TR } from "../../../components/Table/tableStyles.js"
import StatusBadge from "./StatusBadge.jsx"

const COLUMNS = 5

// Список власних завдань (фільтр за автором — на бекенді, MassSearchJobService::listForUser()).
// Перегляд — окрема сторінка /mass-search/:id, не модалка: прогрес по рядках видно наживо.
/** vm — MassSearchListViewModel. */
const JobsTable = ({ vm }) => {
    const { jobs, isLoading } = vm

    return (
        <div data-i-doc="widget:mass-search-jobs-table">
            <div className={TABLE_WRAP}>
                <table className={TABLE}>
                    <thead>
                        <tr>
                            <th className={TH}>Файл</th>
                            <th className={TH}>Рядків</th>
                            <th className={TH}>Статус</th>
                            <th className={TH}>Створено</th>
                            <th className={twMerge(TH, "w-20")}><span className="sr-only">Дії</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading &&
                            <tr><td colSpan={COLUMNS} className={TD_EMPTY}>Завантаження…</td></tr>
                        }
                        {!isLoading && jobs.length === 0 &&
                            <tr>
                                <td colSpan={COLUMNS} className={TD_EMPTY}>
                                    Завдань ще немає — завантажте файл, щоб створити перше
                                </td>
                            </tr>
                        }
                        {jobs.map((job) => (
                            <tr key={job.id} className={TR}>
                                <td className={twMerge(TD, "py-2")}>
                                    <Link to={`/mass-search/${job.id}`}
                                          className="text-sm font-medium text-gray-800 hover:text-blue-600 hover:underline dark:text-gray-200 dark:hover:text-blue-400">
                                        {job.file_name || `Завдання #${job.id}`}
                                    </Link>
                                </td>
                                <td className={twMerge(TD, "py-2")}>{job.items_count}</td>
                                <td className={twMerge(TD, "py-2")}><StatusBadge status={job.status}/></td>
                                <td className={twMerge(TD, "whitespace-nowrap py-2")}>
                                    {job.created_at ? format(new Date(job.created_at), "dd.MM.yyyy HH:mm") : "—"}
                                </td>
                                <td className={twMerge(TD, "py-1.5")}>
                                    <div className="flex items-center justify-end gap-0.5">
                                        <Tooltip content="Переглянути дані/результати">
                                            <Link to={`/mass-search/${job.id}`}
                                                  aria-label={`Переглянути завдання ${job.file_name || job.id}`}
                                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-600 transition hover:bg-gray-100 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-neutral-700 dark:hover:text-blue-400">
                                                <i className="fa-regular fa-eye" aria-hidden="true"></i>
                                            </Link>
                                        </Tooltip>
                                        <Tooltip content="Видалити завдання">
                                            <IconButton size="xs" variant="text" color="error"
                                                        aria-label={`Видалити завдання ${job.file_name || job.id}`}
                                                        onClick={() => vm.askDelete(job)}>
                                                <i className="fa-regular fa-trash" aria-hidden="true"></i>
                                            </IconButton>
                                        </Tooltip>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <ConfirmModal
                open={Boolean(vm.deletingJob)}
                onClose={vm.cancelDelete}
                onConfirm={vm.confirmDelete}
                isLoading={vm.cmd.remove.isPending}
                title="Видалити завдання?"
                message={vm.deletingJob ? `Завдання «${vm.deletingJob.file_name || vm.deletingJob.id}» разом з усіма рядками буде видалено.` : ""}
            />
        </div>
    )
}

export default observer(JobsTable)
