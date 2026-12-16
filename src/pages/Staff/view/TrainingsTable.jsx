import { observer } from "mobx-react-lite"
import { Tooltip } from "@material-tailwind/react"
import { format } from "date-fns"
import { twMerge } from "tailwind-merge"
import IconButton from "../../../components/Buttons/IconButton.jsx"
import SearchInput from "../../../components/fields/SearchInput.jsx"
import ChipToggle from "../../../components/fields/ChipToggle.jsx"
import ChipResetButton from "../../../components/fields/ChipResetButton.jsx"
import ConfirmModal from "../../../components/Modal/ConfirmModal.jsx"
import { TABLE, TABLE_BAR, TABLE_WRAP, TD, TD_EMPTY, TH, TR } from "../../../components/Table/tableStyles.js"
import TrainingModal from "./TrainingModal.jsx"

const formatDate = (value) => format(new Date(value), "dd.MM.yyyy")

const ACTION_LINK = "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition"

/** vm — TrainingsViewModel. */
const TrainingsTable = ({ vm }) => {
    const { filtered, canManage, isLoading } = vm
    const columns = canManage ? 6 : 5

    return (
        <div data-i-doc="widget:staff-trainings-table">
            <div className={twMerge(TABLE_BAR, "mb-3 gap-1.5")}>
                <div className="w-64">
                    <SearchInput size="xs" name="q" value={vm.q} onChange={(e) => vm.setQ(e.target.value)}
                                 placeholder="Курс, місце, учасник…" icon="fa-regular fa-magnifying-glass"/>
                </div>

                <span className="mx-0.5 h-5 w-px bg-gray-200 dark:bg-neutral-700" aria-hidden="true"></span>

                {vm.years.map((y) => (
                    <ChipToggle key={y} active={vm.year === y} onClick={() => vm.toggleYear(y)}
                                icon="fa-regular fa-calendar" label={String(y)}/>
                ))}
                <ChipToggle active={vm.year === null} onClick={() => vm.setYear(null)} label="Усі роки"/>
                <ChipResetButton onClick={vm.resetFilters} hasActive={vm.hasActive} label="Скинути"/>

                <span className="ml-2 text-xs text-gray-600 dark:text-gray-400">
                    Курсів: {filtered.length} · Учасників: {vm.participantsTotal}
                </span>

                {/* Експорт — право read (як і сама таблиця), з поточними фільтрами. */}
                <a href={vm.exportUrl}
                   className={`${ACTION_LINK} ml-auto border-gray-200 bg-white text-gray-700 hover:border-green-600 hover:text-green-700 dark:border-neutral-600 dark:bg-neutral-900 dark:text-gray-300 dark:hover:border-green-500 dark:hover:text-green-400`}>
                    <i className="fa-regular fa-file-excel text-green-700 dark:text-green-400" aria-hidden="true"></i>
                    Експорт в Excel
                </a>

                {canManage &&
                    <button type="button" onClick={vm.openCreate}
                            className={`${ACTION_LINK} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`}>
                        <i className="fa-solid fa-plus" aria-hidden="true"></i>
                        Новий курс
                    </button>
                }
            </div>

            <div className={TABLE_WRAP}>
                <table className={TABLE}>
                    <thead>
                        <tr>
                            <th className={TH}>Курс</th>
                            <th className={TH}>Період</th>
                            <th className={TH}>Місце проведення</th>
                            <th className={TH}>Контактна особа</th>
                            <th className={TH}>Учасники</th>
                            {canManage && <th className={twMerge(TH, "w-20")}><span className="sr-only">Дії</span></th>}
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading &&
                            <tr><td colSpan={columns} className={TD_EMPTY}>Завантаження…</td></tr>
                        }
                        {!isLoading && filtered.length === 0 &&
                            <tr><td colSpan={columns} className={TD_EMPTY}>Нічого не знайдено</td></tr>
                        }
                        {filtered.map((training) => (
                            <tr key={training.id} className={TR}>
                                <td className={twMerge(TD, "py-2 text-sm font-medium text-gray-800 dark:text-gray-200")}>
                                    {training.name}
                                </td>
                                <td className={twMerge(TD, "whitespace-nowrap py-2")}>
                                    {formatDate(training.start_date)} — {formatDate(training.end_date)}
                                </td>
                                <td className={twMerge(TD, "py-2")}>{training.company?.name || "—"}</td>
                                <td className={twMerge(TD, "py-2")}>{training.contact_person || "—"}</td>
                                <td className={twMerge(TD, "py-2")}>
                                    <div className="flex flex-wrap gap-1">
                                        {training.users.map((u) => (
                                            <span key={u.id}
                                                  className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium leading-4 text-gray-700 dark:bg-neutral-700 dark:text-gray-200">
                                                {u.name}
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                {canManage &&
                                    <td className={twMerge(TD, "py-1.5")}>
                                        <div className="flex items-center justify-end gap-0.5">
                                            <Tooltip content="Редагувати курс">
                                                <IconButton size="xs" variant="text" color="secondary"
                                                            aria-label={`Редагувати курс ${training.name}`}
                                                            onClick={() => vm.openEdit(training)}>
                                                    <i className="fa-regular fa-pen" aria-hidden="true"></i>
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip content="Видалити курс">
                                                <IconButton size="xs" variant="text" color="error"
                                                            aria-label={`Видалити курс ${training.name}`}
                                                            onClick={() => vm.askDelete(training)}>
                                                    <i className="fa-regular fa-trash" aria-hidden="true"></i>
                                                </IconButton>
                                            </Tooltip>
                                        </div>
                                    </td>
                                }
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <TrainingModal
                open={vm.isCreateOpen || Boolean(vm.editingTraining)}
                registry={vm}
                training={vm.editingTraining}
                onClose={vm.closeForm}
            />

            <ConfirmModal
                open={Boolean(vm.deletingTraining)}
                onClose={vm.cancelDelete}
                onConfirm={vm.confirmDelete}
                isLoading={vm.cmd.remove.isPending}
                title="Видалити курс?"
                message={vm.deletingTraining ? `Курс «${vm.deletingTraining.name}» буде видалено.` : ""}
            />
        </div>
    )
}

export default observer(TrainingsTable)
