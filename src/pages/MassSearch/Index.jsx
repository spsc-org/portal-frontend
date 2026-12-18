import { observer } from "mobx-react-lite"
import { useNavigate } from "react-router"
import PageHeader from "../../layouts/app/PageHeader.jsx"
import { HeaderButton } from "../../layouts/app/HeaderButtons.jsx"
import { useViewModel } from "../../shared/mvvm/useViewModel.js"
import { ViewModelProvider } from "../../shared/mvvm/ViewModelContext.jsx"
import { MassSearchListViewModel } from "./viewmodel/MassSearchViewModels.js"
import JobsTable from "./view/JobsTable.jsx"
import ImportJobModal from "./view/ImportJobModal.jsx"

// Масовий пошук: імпорт Excel-списку субʼєктів як "завдання" з історією;
// пошук по консолідованому масиву — на сторінці завдання (/mass-search/:jobId).
// Порт origin ReactPages/MassSearch/Index.jsx; доступ — pageAccess + Gate mass-search.read.
const MassSearchIndex = () => {
    const vm = useViewModel((deps) => new MassSearchListViewModel(deps))
    const navigate = useNavigate()

    return (
        <ViewModelProvider value={vm}>
            <PageHeader
                title="Масовий пошук"
                actions={<HeaderButton icon="fa-solid fa-plus" onClick={vm.openImport}>Новий масовий пошук</HeaderButton>}
            />
            <div data-i-doc="page:mass-search" className="mt-4">
                <JobsTable vm={vm}/>
            </div>
            <ImportJobModal
                open={vm.isImportOpen}
                onClose={vm.closeImport}
                onImported={(job) => navigate(`/mass-search/${job.id}`)}
            />
        </ViewModelProvider>
    )
}

export default observer(MassSearchIndex)
