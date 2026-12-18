import { observer } from "mobx-react-lite"
import { useSearchParams } from "react-router"
import StaffLayout from "./shared/ui/StaffLayout.jsx"
import { useViewModel } from "../../shared/mvvm/useViewModel.js"
import { ViewModelProvider } from "../../shared/mvvm/ViewModelContext.jsx"
import { usePageTitle } from "../../shared/hooks/usePageTitle.js"
import ComingSoonPlaceholder from "../../components/SecondaryNav/ComingSoonPlaceholder.jsx"
import { TrainingsViewModel } from "./viewmodel/TrainingsViewModels.js"
import TrainingsTable from "./view/TrainingsTable.jsx"

// Реєстр "Навчання" — курси персоналу (період, місце проведення, контактна особа, учасники).
// Порт origin ReactPages/Staff/TrainingsPage.jsx; права staff-trainings.read / .manage.
// ?training={id} — посилання на курс (з календаря Присутності): VM перестворюється через key.
const TrainingsPage = () => {
  const [searchParams] = useSearchParams()
  const focusTrainingId = searchParams.get("training")
  return <TrainingsContent key={focusTrainingId ?? ""} focusTrainingId={focusTrainingId} />
}

const TrainingsContent = observer(({ focusTrainingId }) => {
  const vm = useViewModel((deps) => new TrainingsViewModel({ ...deps, focusTrainingId }))
  usePageTitle("Навчання")

  return (
    <ViewModelProvider value={vm}>
      <StaffLayout data-i-doc="page:staff-trainings" active="trainings">
        {vm.canView ? (
          <div className="mt-4">
            <TrainingsTable vm={vm} />
          </div>
        ) : (
          <ComingSoonPlaceholder
            icon="fa-solid fa-lock"
            title="Немає доступу"
            description="Зверніться до адміністратора, щоб отримати доступ до реєстру навчань."
          />
        )}
      </StaffLayout>
    </ViewModelProvider>
  )
})

export default TrainingsPage
