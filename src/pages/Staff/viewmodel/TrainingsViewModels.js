import { observable, when } from 'mobx'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { makeViewModel } from '../../../shared/mvvm/makeViewModel.js'
import { createCommands } from '../../../shared/mvvm/commands.js'
import { canManageTrainings, canViewTrainings } from '../shared/lib/trainingPermissions.js'
import { TRAINING_COMMANDS, trainingQueries, trainingsExportUrl } from '../model/trainingApi.js'

const STORAGE_Q = 'staff.trainings.filters.q'
const STORAGE_YEAR = 'staff.trainings.filters.year'
const DEFAULT_COMPANY_NAME = 'СБУ'

const readStored = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}
const writeStored = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // приватний режим / заблоковане сховище — фільтр просто не запам'ятається
  }
}

const yearOf = (date) => Number(String(date).slice(0, 4))

// Курс "стосується" року, якщо його період перетинає цей рік
// (бекенд: Training::scopeOverlappingYear — експорт має збігатися з таблицею).
// Курс без дат (запланований з плану потоків) видно в будь-якому році.
export const isPlanned = (training) => !training.start_date
const overlapsYear = (training, year) =>
  isPlanned(training) || (yearOf(training.start_date) <= year && yearOf(training.end_date) >= year)

// Бекенд: Training::scopeSearch (+ № потоку — точний збіг).
const matchesQuery = (training, q) => {
  const needle = q.toLowerCase().trim()
  if (training.stream_number && String(training.stream_number) === needle.replace(/^№\s*/, '')) return true
  return [training.name, training.company?.name, training.contact_person, ...training.users.map((u) => u.name)]
    .some((value) => (value || '').toLowerCase().includes(needle))
}

// Курси з датами — як віддає бекенд (новіші вище), заплановані — наприкінці за № потоку.
const byPlannedLast = (a, b) => {
  if (isPlanned(a) !== isPlanned(b)) return isPlanned(a) ? 1 : -1
  if (isPlanned(a)) return (a.stream_number ?? Infinity) - (b.stream_number ?? Infinity) || a.id - b.id
  return 0
}

/** /staff/trainings: реєстр курсів — фільтри (рік, пошук), CRUD (право manage), експорт. */
export class TrainingsViewModel {
  currentYear = new Date().getFullYear()
  q = ''
  year = null // null = усі роки
  isCreateOpen = false
  isImportOpen = false
  editingTraining = null
  /** Курс-зразок для "Дублювати": нова форма з його полями, без учасників. */
  duplicatingTraining = null
  deletingTraining = null
  // Deep link ?training={id} (посилання з календаря Присутності): показати й підсвітити курс.
  focusTrainingId = null
  highlightedTrainingId = null

  constructor({ scope, stores, focusTrainingId }) {
    this.scope = scope
    this.stores = stores
    this.focusTrainingId = Number(focusTrainingId) || null
    this.q = readStored(STORAGE_Q, '')
    this.year = readStored(STORAGE_YEAR, this.currentYear)
    makeViewModel(this, {
      editingTraining: observable.ref, duplicatingTraining: observable.ref, deletingTraining: observable.ref,
    })

    const enabled = () => ({ enabled: this.canView })
    this.optionsQuery = scope.query({ ...trainingQueries.options, options: enabled })
    this.listQuery = scope.query({ ...trainingQueries.list, options: enabled })
    this.cmd = createCommands(scope, { remove: TRAINING_COMMANDS.remove })
  }

  mount() {
    if (!this.focusTrainingId) return undefined
    return when(() => this.listQuery.isSuccess, () => this.applyFocus())
  }

  /**
   * Фільтри підлаштовуються під курс лише для цього перегляду (без запису в
   * localStorage): рік — якщо курс у нього не потрапляє, пошук — якщо не збігається.
   */
  applyFocus() {
    const training = this.trainings.find((t) => t.id === this.focusTrainingId)
    if (!training) {
      toast.error('Курс не знайдено — можливо, його видалено')
      return
    }
    if (this.year !== null && !overlapsYear(training, this.year)) this.year = yearOf(training.start_date)
    if (this.q && !matchesQuery(training, this.q)) this.q = ''
    this.highlightedTrainingId = training.id
  }

  get auth() { return this.stores.session.auth }
  get canView() { return canViewTrainings(this.auth) }
  get canManage() { return canManageTrainings(this.auth) }
  get isLoading() { return this.listQuery.isLoading }
  get users() { return this.optionsQuery.data?.users || [] }
  get companies() { return this.optionsQuery.data?.companies || [] }
  get studyForms() { return this.optionsQuery.data?.study_forms || [] }
  studyFormLabel(value) { return this.studyForms.find((f) => f.value === value)?.label || '' }
  get trainings() { return this.listQuery.data || [] }

  /** Роки, що зустрічаються в реєстрі (+ поточний), від нових до старих — чипи фільтра. */
  get years() {
    const set = new Set([this.currentYear])
    this.trainings.filter((t) => !isPlanned(t)).forEach((t) => {
      for (let y = yearOf(t.start_date); y <= yearOf(t.end_date); y++) set.add(y)
    })
    return [...set].sort((a, b) => b - a)
  }

  get filtered() {
    return this.trainings
      .filter((t) => (this.year === null || overlapsYear(t, this.year)) && (!this.q || matchesQuery(t, this.q)))
      .sort(byPlannedLast)
  }

  get participantsTotal() { return new Set(this.filtered.flatMap((t) => t.users.map((u) => u.id))).size }
  get hasActive() { return Boolean(this.q) || this.year !== this.currentYear }
  get exportUrl() { return trainingsExportUrl({ year: this.year, q: this.q }) }

  setQ(value) {
    this.q = value || ''
    writeStored(STORAGE_Q, this.q)
  }

  setYear(value) {
    this.year = value
    writeStored(STORAGE_YEAR, value)
  }

  /** Повторний клік по активному року знімає фільтр (усі роки). */
  toggleYear(year) { this.setYear(this.year === year ? null : year) }

  resetFilters() {
    this.setQ('')
    this.setYear(this.currentYear)
  }

  get plannedCount() { return this.filtered.filter(isPlanned).length }

  openCreate() { this.isCreateOpen = true }
  openImport() { this.isImportOpen = true }
  closeImport() { this.isImportOpen = false }
  openEdit(training) { this.editingTraining = training }
  openDuplicate(training) { this.duplicatingTraining = training }
  get isFormOpen() { return this.isCreateOpen || Boolean(this.editingTraining || this.duplicatingTraining) }
  closeForm() {
    this.isCreateOpen = false
    this.editingTraining = null
    this.duplicatingTraining = null
  }

  askDelete(training) { this.deletingTraining = training }
  cancelDelete() { this.deletingTraining = null }
  confirmDelete() {
    if (!this.deletingTraining) return
    this.cmd.remove.mutate(this.deletingTraining.id, { onSuccess: () => this.cancelDelete() })
  }
}

/**
 * Форма курсу (створення/редагування). Створюється при відкритті модалки, тож
 * поля заповнюються один раз — оновлення довідника (нове місце) їх не скидає.
 */
export class TrainingFormViewModel {
  name = ''
  streamNumber = ''
  startDate = undefined
  endDate = undefined
  durationDays = ''
  studyForm = null
  seats = ''
  company = null
  contactPerson = ''
  participants = []

  /**
   * `training` — редагування; `template` — дублювання: новий курс з полями зразка,
   * але без учасників (їх набирають наново).
   */
  constructor({ scope, registry, training, template }) {
    this.scope = scope
    this.registry = registry
    this.training = training ?? null
    this.isDuplicate = !training && Boolean(template)
    const source = training || template
    if (source) {
      this.name = source.name || ''
      this.streamNumber = source.stream_number ? String(source.stream_number) : ''
      this.durationDays = source.duration_days ? String(source.duration_days) : ''
      this.studyForm = source.study_form || null
      this.seats = source.seats ? String(source.seats) : ''
      this.startDate = source.start_date ? new Date(source.start_date) : undefined
      this.endDate = source.end_date ? new Date(source.end_date) : undefined
      this.company = source.company || null
      this.contactPerson = source.contact_person || ''
    }
    if (training) this.participants = (training.users || []).map((u) => ({ id: u.id, name: u.name }))
    makeViewModel(this, {
      registry: false, training: false, isDuplicate: false, company: observable.ref, participants: observable.ref,
    })
    this.cmd = createCommands(scope, {
      create: TRAINING_COMMANDS.create,
      update: TRAINING_COMMANDS.update,
      createCompany: TRAINING_COMMANDS.createCompany,
    })
  }

  get isEditing() { return Boolean(this.training) }
  get isPending() { return this.cmd.create.isPending || this.cmd.update.isPending }
  get isCompanyPending() { return this.cmd.createCompany.isPending }
  get users() { return this.registry.users }
  get companies() { return this.registry.companies }
  get studyForms() { return this.registry.studyForms }
  get selectedStudyForm() { return this.studyForms.find((f) => f.value === this.studyForm) || null }

  /** Новий курс — за замовчуванням "СБУ" (довідник може довантажитись після відкриття). */
  get selectedCompany() {
    if (this.company || this.isEditing) return this.company
    return this.companies.find((c) => c.name === DEFAULT_COMPANY_NAME) || null
  }

  get datesInvalid() { return Boolean(this.startDate && this.endDate && this.endDate < this.startDate) }
  /** Дати — обидві або жодної (без дат курс вважається запланованим). */
  get datesIncomplete() { return Boolean(this.startDate) !== Boolean(this.endDate) }

  /** Порожньо → null; інакше ціле в [min, max], або NaN (невалідне). */
  static positiveInt(value, max) {
    const text = String(value ?? '').trim()
    if (!text) return null
    const n = Number(text)
    return Number.isInteger(n) && n >= 1 && n <= max ? n : NaN
  }
  get streamNumberValue() { return TrainingFormViewModel.positiveInt(this.streamNumber, 99999) }
  get durationValue() { return TrainingFormViewModel.positiveInt(this.durationDays, 365) }
  get seatsValue() { return TrainingFormViewModel.positiveInt(this.seats, 1000) }
  get numbersInvalid() {
    return [this.streamNumberValue, this.durationValue, this.seatsValue].some((v) => Number.isNaN(v))
  }

  // Учасники й дати не обов'язкові: курс з плану заводять заздалегідь, решту — пізніше.
  get isValid() {
    return Boolean(this.name.trim() && !this.datesInvalid && !this.datesIncomplete && !this.numbersInvalid
      && this.selectedCompany?.id)
  }

  setName(value) { this.name = value }
  setStreamNumber(value) { this.streamNumber = value }
  setDurationDays(value) { this.durationDays = value }
  setStudyForm(option) { this.studyForm = option?.value ?? null }
  setSeats(value) { this.seats = value }
  setStartDate(value) { this.startDate = value }
  setEndDate(value) { this.endDate = value }
  setContactPerson(value) { this.contactPerson = value }
  setParticipants(value) { this.participants = value || [] }

  /** "Додати місце проведення …" одразу зберігає його в довідник і обирає. */
  setCompany(option) {
    if (!option?.__isNew__) {
      this.company = option
      return
    }
    const name = option.value.trim()
    if (!name) return
    this.cmd.createCompany.mutate(name, { onSuccess: (created) => this.setCompanyCreated(created) })
  }

  setCompanyCreated(company) { this.company = company }

  save(onSuccess) {
    if (!this.isValid) return
    const payload = {
      name: this.name.trim(),
      streamNumber: this.streamNumberValue,
      startDate: this.startDate ? format(this.startDate, 'yyyy-MM-dd') : null,
      endDate: this.endDate ? format(this.endDate, 'yyyy-MM-dd') : null,
      durationDays: this.durationValue,
      studyForm: this.studyForm,
      seats: this.seatsValue,
      company: this.selectedCompany,
      contactPerson: this.contactPerson.trim(),
      userIds: this.participants.map((u) => u.id),
    }
    if (this.isEditing) this.cmd.update.mutate({ trainingId: this.training.id, ...payload }, { onSuccess })
    else this.cmd.create.mutate(payload, { onSuccess })
  }
}

/**
 * Імпорт курсів з Excel: файл + місце проведення за замовчуванням →
 * "Перевірити" (dry run, звіт без збереження) → "Імпортувати" (той самий файл).
 * Створюється при відкритті модалки.
 */
export class TrainingImportViewModel {
  file = null
  company = null
  preview = null // звіт dry run
  result = null // звіт справжнього імпорту
  fileError = ''

  constructor({ scope, registry }) {
    this.scope = scope
    this.registry = registry
    makeViewModel(this, { registry: false, file: observable.ref, company: observable.ref, preview: observable.ref, result: observable.ref })
    this.cmd = createCommands(scope, { import: TRAINING_COMMANDS.import })
  }

  get companies() { return this.registry.companies }
  get selectedCompany() {
    return this.company || this.companies.find((c) => c.name === DEFAULT_COMPANY_NAME) || null
  }
  get isPending() { return this.cmd.import.isPending }
  get report() { return this.result || this.preview }
  get canImport() {
    const s = this.preview?.summary
    return Boolean(s && !this.result && s.create + s.update > 0)
  }

  setFile(file) {
    this.file = file || null
    this.preview = null
    this.result = null
    this.fileError = ''
  }
  setCompany(option) {
    this.company = option
    this.preview = null
  }

  async run(dryRun) {
    if (!this.file) return
    this.fileError = ''
    try {
      const report = await this.cmd.import.run({ file: this.file, companyId: this.selectedCompany?.id, dryRun })
      this.setReport(report, dryRun)
    } catch (error) {
      this.setFileError(error?.payload?.data?.error || '')
    }
  }
  check() { return this.run(true) }
  confirm() { return this.run(false) }

  setReport(report, dryRun) {
    if (dryRun) this.preview = report
    else {
      this.result = report
      const { create, update } = report.summary
      toast.success(`Імпорт завершено: додано ${create}, оновлено ${update}`)
    }
  }
  setFileError(message) { this.fileError = message }
}
