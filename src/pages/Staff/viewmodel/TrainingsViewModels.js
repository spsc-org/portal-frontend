import { observable } from 'mobx'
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
const overlapsYear = (training, year) => yearOf(training.start_date) <= year && yearOf(training.end_date) >= year

// Бекенд: Training::scopeSearch.
const matchesQuery = (training, q) => {
  const needle = q.toLowerCase()
  return [training.name, training.company?.name, training.contact_person, ...training.users.map((u) => u.name)]
    .some((value) => (value || '').toLowerCase().includes(needle))
}

/** /staff/trainings: реєстр курсів — фільтри (рік, пошук), CRUD (право manage), експорт. */
export class TrainingsViewModel {
  currentYear = new Date().getFullYear()
  q = ''
  year = null // null = усі роки
  isCreateOpen = false
  editingTraining = null
  deletingTraining = null

  constructor({ scope, stores }) {
    this.scope = scope
    this.stores = stores
    this.q = readStored(STORAGE_Q, '')
    this.year = readStored(STORAGE_YEAR, this.currentYear)
    makeViewModel(this, { editingTraining: observable.ref, deletingTraining: observable.ref })

    const enabled = () => ({ enabled: this.canView })
    this.optionsQuery = scope.query({ ...trainingQueries.options, options: enabled })
    this.listQuery = scope.query({ ...trainingQueries.list, options: enabled })
    this.cmd = createCommands(scope, { remove: TRAINING_COMMANDS.remove })
  }

  get auth() { return this.stores.session.auth }
  get canView() { return canViewTrainings(this.auth) }
  get canManage() { return canManageTrainings(this.auth) }
  get isLoading() { return this.listQuery.isLoading }
  get users() { return this.optionsQuery.data?.users || [] }
  get companies() { return this.optionsQuery.data?.companies || [] }
  get trainings() { return this.listQuery.data || [] }

  /** Роки, що зустрічаються в реєстрі (+ поточний), від нових до старих — чипи фільтра. */
  get years() {
    const set = new Set([this.currentYear])
    this.trainings.forEach((t) => {
      for (let y = yearOf(t.start_date); y <= yearOf(t.end_date); y++) set.add(y)
    })
    return [...set].sort((a, b) => b - a)
  }

  get filtered() {
    return this.trainings.filter((t) => (this.year === null || overlapsYear(t, this.year)) && (!this.q || matchesQuery(t, this.q)))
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

  openCreate() { this.isCreateOpen = true }
  openEdit(training) { this.editingTraining = training }
  closeForm() {
    this.isCreateOpen = false
    this.editingTraining = null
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
  startDate = undefined
  endDate = undefined
  company = null
  contactPerson = ''
  participants = []

  constructor({ scope, registry, training }) {
    this.scope = scope
    this.registry = registry
    this.training = training ?? null
    if (training) {
      this.name = training.name || ''
      this.startDate = training.start_date ? new Date(training.start_date) : undefined
      this.endDate = training.end_date ? new Date(training.end_date) : undefined
      this.company = training.company || null
      this.contactPerson = training.contact_person || ''
      this.participants = (training.users || []).map((u) => ({ id: u.id, name: u.name }))
    }
    makeViewModel(this, { registry: false, training: false, company: observable.ref, participants: observable.ref })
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

  /** Новий курс — за замовчуванням "СБУ" (довідник може довантажитись після відкриття). */
  get selectedCompany() {
    if (this.company || this.isEditing) return this.company
    return this.companies.find((c) => c.name === DEFAULT_COMPANY_NAME) || null
  }

  get datesInvalid() { return Boolean(this.startDate && this.endDate && this.endDate < this.startDate) }

  get isValid() {
    return Boolean(this.name.trim() && this.startDate && this.endDate && !this.datesInvalid
      && this.selectedCompany?.id && this.participants.length > 0)
  }

  setName(value) { this.name = value }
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
      startDate: format(this.startDate, 'yyyy-MM-dd'),
      endDate: format(this.endDate, 'yyyy-MM-dd'),
      company: this.selectedCompany,
      contactPerson: this.contactPerson.trim(),
      userIds: this.participants.map((u) => u.id),
    }
    if (this.isEditing) this.cmd.update.mutate({ trainingId: this.training.id, ...payload }, { onSuccess })
    else this.cmd.create.mutate(payload, { onSuccess })
  }
}
