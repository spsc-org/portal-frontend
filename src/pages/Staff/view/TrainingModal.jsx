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

// Створення/редагування курсу. Місце проведення (у коді/БД — `company`) —
// довідник; нове місце, введене в селекторі, одразу зберігається в БД і обирається.
const TrainingModalInner = observer(({ registry, training, template, onClose }) => {
    const vm = useViewModel((deps) => new TrainingFormViewModel({ ...deps, registry, training, template }))

    return (
        <Modal data-i-doc="modal:staff-trainings-add-edit" open onClose={onClose} size="md">
            <ModalHeader title={vm.isEditing ? "Редагувати курс" : vm.isDuplicate ? "Дублювати курс" : "Новий курс"}/>
            <ModalBody className="flex flex-col gap-3">
                <div className="grid grid-cols-[7rem_1fr] gap-3">
                    <Input label="№ потоку" name="stream_number" inputMode="numeric" value={vm.streamNumber}
                           error={Number.isNaN(vm.streamNumberValue) ? "Ціле число" : ""}
                           onChange={(e) => vm.setStreamNumber(e.target.value)}/>
                    <Input label="Назва курсу" isRequired name="name" value={vm.name}
                           onChange={(e) => vm.setName(e.target.value)}/>
                </div>
                {/* Дати не обов'язкові: курс з плану потоків заводять без них (запланований). */}
                <div className="grid grid-cols-2 gap-3">
                    <DatePicker label="Дата початку" value={vm.startDate} onChange={vm.setStartDate}
                                error={vm.datesIncomplete && !vm.startDate ? "Вкажіть обидві дати або жодної" : ""}/>
                    <DatePicker label="Дата закінчення" value={vm.endDate} onChange={vm.setEndDate}
                                error={vm.datesInvalid ? "Не може бути раніше дати початку"
                                    : vm.datesIncomplete && !vm.endDate ? "Вкажіть обидві дати або жодної" : ""}/>
                </div>
                <div className="grid grid-cols-3 gap-3">
                    <Input label="Тривалість (днів)" name="duration_days" inputMode="numeric" value={vm.durationDays}
                           error={Number.isNaN(vm.durationValue) ? "Від 1 до 365" : ""}
                           onChange={(e) => vm.setDurationDays(e.target.value)}/>
                    <SingleSelect
                        id="training-study-form"
                        label="Форма навчання"
                        isClearable
                        closeMenuOnSelect
                        options={vm.studyForms}
                        value={vm.selectedStudyForm}
                        onChange={vm.setStudyForm}
                        getOptionLabel={(f) => f.label}
                    />
                    <Input label="К-сть місць" name="seats" inputMode="numeric" value={vm.seats}
                           error={Number.isNaN(vm.seatsValue) ? "Від 1 до 1000" : ""}
                           onChange={(e) => vm.setSeats(e.target.value)}/>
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
                    placeholder="Можна додати пізніше"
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
