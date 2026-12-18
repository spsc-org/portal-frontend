import { observer } from "mobx-react-lite"
import { useParams } from "react-router"
import { Tooltip } from "@material-tailwind/react"
import PageHeader from "../../layouts/app/PageHeader.jsx"
import { HeaderButton } from "../../layouts/app/HeaderButtons.jsx"
import AdvancedSelectWithDefaults from "../../components/fields/AdvancedSelectWithDefaults.jsx"
import ComingSoonPlaceholder from "../../components/SecondaryNav/ComingSoonPlaceholder.jsx"
import { useViewModel } from "../../shared/mvvm/useViewModel.js"
import { ViewModelProvider } from "../../shared/mvvm/ViewModelContext.jsx"
import { massSearchJobExportUrl } from "./model/massSearchApi.js"
import { MassSearchJobViewModel } from "./viewmodel/MassSearchViewModels.js"
import StatusBadge from "./view/StatusBadge.jsx"
import JobItemsTable from "./view/JobItemsTable.jsx"

const BREADCRUMBS = [{ label: "Масовий пошук", href: "/mass-search" }]

const EXPORT_LINK =
    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 transition-colors hover:border-green-600 hover:text-green-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-300 dark:hover:border-green-500 dark:hover:text-green-400"

const HeaderActions = observer(({ vm }) => {
    const { job, isRunning } = vm
    if (!job) return null
    return (
        <>
            {vm.hasRunOnce && (isRunning ? (
                <Tooltip content="Дочекайтесь завершення пошуку — під час виконання експорт може містити суміш старих і нових результатів">
                    <span className={`${EXPORT_LINK} cursor-not-allowed opacity-50`} aria-disabled="true">
                        <i className="fa-regular fa-file-excel" aria-hidden="true"></i>Експортувати
                    </span>
                </Tooltip>
            ) : (
                <a href={massSearchJobExportUrl(job.id)} className={EXPORT_LINK}>
                    <i className="fa-regular fa-file-excel text-green-700 dark:text-green-400" aria-hidden="true"></i>Експортувати
                </a>
            ))}
            {isRunning &&
                <HeaderButton tone="default" icon="fa-solid fa-stop" onClick={vm.cancelSearch}
                              disabled={job.cancel_requested || vm.cmd.cancel.isPending}>
                    {job.cancel_requested ? "Зупиняється…" : "Зупинити"}
                </HeaderButton>
            }
            <HeaderButton icon={vm.cmd.run.isPending ? "fa-solid fa-spinner animate-spin" : "fa-solid fa-magnifying-glass"}
                          onClick={vm.runSearch} disabled={isRunning || vm.cmd.run.isPending}>
                {job.status === "draft" ? "Запустити пошук" : "Перезапустити пошук"}
            </HeaderButton>
        </>
    )
})

const JobContent = observer(({ vm }) => {
    const { job, isRunning } = vm

    if (vm.isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <i className="fa-solid fa-spinner animate-spin text-2xl text-blue-600" aria-label="Завантаження"></i>
            </div>
        )
    }
    if (vm.isError || !job) {
        return (
            <ComingSoonPlaceholder
                icon="fa-solid fa-circle-exclamation"
                title="Завдання недоступне"
                description="Його не знайдено, видалено або воно належить іншому користувачу."
            />
        )
    }

    return (
        <div className="mt-4 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                <StatusBadge status={job.status}/>
                <span>Рядків: {job.items_count}</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <AdvancedSelectWithDefaults
                    size="xs"
                    isMulti
                    isDisabled={isRunning}
                    options={vm.searchMethods}
                    label="Методи пошуку (усі не обрано = лише базовий)"
                    id="searchMethods"
                    selectedOptions={vm.selectedMethods}
                    onChange={vm.setMethods}
                />
                <AdvancedSelectWithDefaults
                    size="xs"
                    isMulti
                    isDisabled={isRunning}
                    options={vm.groups}
                    label="Бази даних (нічого не обрано = усі)"
                    id="groups"
                    selectedOptions={vm.selectedGroups}
                    onChange={vm.setGroups}
                />
            </div>

            {vm.showProgress &&
                <div>
                    <div className="mb-1 flex justify-between text-xs text-gray-600 dark:text-gray-400">
                        <span>
                            Опрацьовано {job.processed_items_count} з {job.items_count}
                            {isRunning && job.current_row_number != null &&
                                <> · опрацьовується рядок №{job.current_row_number}</>
                            }
                        </span>
                        <span>{vm.progressPct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-neutral-700" role="progressbar"
                         aria-valuemin={0} aria-valuemax={100} aria-valuenow={vm.progressPct}>
                        <div className={`h-full rounded-full transition-all ${isRunning ? "bg-blue-600" : "bg-green-600"}`}
                             style={{ width: `${vm.progressPct}%` }}/>
                    </div>
                </div>
            }

            <div>
                {vm.expandableIds.length > 0 &&
                    <div className="mb-2 flex justify-end gap-3 text-xs">
                        <button type="button" onClick={vm.expandAll}
                                className="font-medium text-blue-600 transition hover:underline dark:text-blue-400">
                            Розгорнути все
                        </button>
                        <button type="button" onClick={vm.collapseAll}
                                className="font-medium text-gray-600 transition hover:underline dark:text-gray-400">
                            Згорнути все
                        </button>
                    </div>
                }
                <JobItemsTable vm={vm}/>
            </div>
        </div>
    )
})

// Перегляд завдання — окрема сторінка (не модалка): прогрес по рядках і готові
// результати видно, поки пошук ще йде. Порт origin ReactPages/MassSearch/JobShow.jsx.
const JobShowContent = observer(({ jobId }) => {
    const vm = useViewModel((deps) => new MassSearchJobViewModel({ ...deps, jobId }))

    return (
        <ViewModelProvider value={vm}>
            <PageHeader title={vm.title} breadcrumbs={BREADCRUMBS} actions={<HeaderActions vm={vm}/>}/>
            <div data-i-doc="page:mass-search-job-show">
                <JobContent vm={vm}/>
            </div>
        </ViewModelProvider>
    )
})

const MassSearchJobShow = () => {
    const { jobId } = useParams()
    return <JobShowContent key={jobId} jobId={Number(jobId)}/>
}

export default MassSearchJobShow
