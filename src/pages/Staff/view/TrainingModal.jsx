import { observer } from "mobx-react-lite"
import { useViewModel } from "../../../shared/mvvm/useViewModel.js"
import { TrainingFormViewModel } from "../viewmodel/TrainingsViewModels.js"
import { Modal, ModalBody, ModalFooter, ModalHeader } from "../../../components/Modal/Modal.jsx"
import Button from "../../../components/Buttons/Button.jsx"
import LoadingButton from "../../../components/Buttons/LoadingButton.jsx"
import Input from "../../../components/fields/Input.jsx"
import SingleSelect from "../../../components/fields/SingleSelect.jsx"
import MultiSelect from "../../../components/fields/MultiSelect.jsx"
import DatePicker from "../../../components/fields/DatePicker.jsx"

// Той самий маркер обов'язкового поля, що й у Input/SingleSelect (isRequired) — DatePicker його не має.
const REQUIRED = <i title="Обов'язкове поле" className="ml-1 fa-solid fa-asterisk text-xs text-red-600"></i>

// Створення/редагування курсу. Місце проведення (у коді/БД — `company`) —
// довідник; нове місце, введене в селекторі, одразу зберігається в БД і обирається.
const TrainingModalInner = observer(({ registry, training, onClose }) => {
    const vm = useViewModel((deps) => new TrainingFormViewModel({ ...deps, registry, training }))

    return (
        <Modal data-i-doc="modal:staff-trainings-add-edit" open onClose={onClose} size="md">
            <ModalHeader title={vm.isEditing ? "Редагувати курс" : "Новий курс"}/>
            <ModalBody className="flex flex-col gap-3">
                <Input label="Назва курсу" isRequired name="name" value={vm.name}
                       onChange={(e) => vm.setName(e.target.value)}/>
                <div className="grid grid-cols-2 gap-3">
                    <DatePicker label={<>Дата початку{REQUIRED}</>} value={vm.startDate} onChange={vm.setStartDate}/>
                    <DatePicker label={<>Дата закінчення{REQUIRED}</>} value={vm.endDate} onChange={vm.setEndDate}
                                error={vm.datesInvalid ? "Не може бути раніше дати початку" : ""}/>
                </div>
                <SingleSelect
                    id="training-place"
                    label="Місце проведення"
                    isRequired
                    isCreatable
                    closeMenuOnSelect
                    disabled={vm.isCompanyPending}
                    options={vm.companies}
                    value={vm.selectedCompany}
                    onChange={vm.setCompany}
                    getOptionLabel={(c) => c.name ?? c.label}
                    formatCreateLabel={(input) => `Додати місце проведення "${input}"`}
                />
                <Input label="Контактна особа курсу" name="contact_person" value={vm.contactPerson}
                       placeholder="ПІБ, телефон…"
                       onChange={(e) => vm.setContactPerson(e.target.value)}/>
                <MultiSelect
                    id="training-users"
                    label="Учасники"
                    isRequired
                    options={vm.users}
                    value={vm.participants}
                    onChange={vm.setParticipants}
                    getOptionLabel={(u) => u.name}
                />
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={onClose} disabled={vm.isPending}>
                    Скасувати
                </Button>
                <LoadingButton color="primary" onClick={() => vm.save(onClose)} isLoading={vm.isPending}
                               disabled={!vm.isValid}>
                    Зберегти
                </LoadingButton>
            </ModalFooter>
        </Modal>
    )
})

/** Монтується лише відкритою — форма заповнюється один раз при відкритті. */
const TrainingModal = ({ open, ...props }) => (open ? <TrainingModalInner {...props}/> : null)

export default TrainingModal
