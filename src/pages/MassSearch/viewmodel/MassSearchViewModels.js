import { observable } from 'mobx'
import { makeViewModel } from '../../../shared/mvvm/makeViewModel.js'
import { createCommands } from '../../../shared/mvvm/commands.js'
import { MASS_SEARCH_COMMANDS, POLLING_STATUSES, massSearchQueries } from '../model/massSearchApi.js'

/** /mass-search: список власних завдань + модалка імпорту + видалення. */
export class MassSearchListViewModel {
  isImportOpen = false
  deletingJob = null

  constructor({ scope }) {
    this.scope = scope
    makeViewModel(this, { deletingJob: observable.ref })
    this.listQuery = scope.query(massSearchQueries.list)
    this.cmd = createCommands(scope, { remove: MASS_SEARCH_COMMANDS.remove })
  }

  get jobs() { return this.listQuery.data || [] }
  get isLoading() { return this.listQuery.isLoading }

  openImport() { this.isImportOpen = true }
  closeImport() { this.isImportOpen = false }

  askDelete(job) { this.deletingJob = job }
  cancelDelete() { this.deletingJob = null }
  confirmDelete() {
    if (!this.deletingJob) return
    this.cmd.remove.mutate(this.deletingJob.id, { onSuccess: () => this.cancelDelete() })
  }
}

/**
 * Двокроковий імпорт (файл → перегляд розпарсених рядків → підтвердження обраних).
 * Без valid/errors: валідація рядків свідомо відкладена (рішення 2026-11-11),
 * тож усі розпарсені рядки позначені одразу. Створюється при відкритті модалки.
 */
export class MassSearchImportViewModel {
  fileName = ''
  rows = []
  selected = {}

  constructor({ scope, onImported, onDone }) {
    this.scope = scope
    this.onImported = onImported
    this.onDone = onDone
    makeViewModel(this, { onImported: false, onDone: false, rows: observable.ref })
    this.cmd = createCommands(scope, { preview: MASS_SEARCH_COMMANDS.preview, commit: MASS_SEARCH_COMMANDS.commit })
  }

  get step() { return this.cmd.preview.isSuccess ? 'preview' : 'pick' }
  get isPreviewPending() { return this.cmd.preview.isPending }
  get isCommitPending() { return this.cmd.commit.isPending }
  get selectedRows() { return this.rows.filter((_, index) => this.selected[index]) }

  pickFile(file) {
    if (!file) return
    this.fileName = file.name
    this.cmd.preview.mutate(file, { onSuccess: (result) => this.setRows(result?.rows || []) })
  }

  setRows(rows) {
    this.rows = rows
    this.selectAll()
  }

  toggleRow(index) { this.selected = { ...this.selected, [index]: !this.selected[index] } }
  selectAll() { this.selected = Object.fromEntries(this.rows.map((_, index) => [index, true])) }
  clearAll() { this.selected = {} }

  back() {
    this.rows = []
    this.selected = {}
    this.cmd.preview.reset()
  }

  submit() {
    if (!this.selectedRows.length) return
    this.cmd.commit.mutate({ rows: this.selectedRows, fileName: this.fileName }, {
      onSuccess: (job) => {
        this.onImported?.(job)
        this.onDone?.()
      },
    })
  }
}

/**
 * /mass-search/:jobId — перегляд завдання: фільтри пошуку, запуск/зупинка,
 * прогрес (опитування що 2 с, поки queued/running), рядки з результатами, експорт.
 */
export class MassSearchJobViewModel {
  // null = користувач ще не змінював — показуємо фільтри останнього запуску
  // (а для ще не запущеного завдання метод "Basic"). Так опитування під час
  // "running" не скидає вибір користувача.
  groupsChoice = null
  methodsChoice = null
  expandedIds = new Set()
  retryingItemId = null

  constructor({ scope, jobId }) {
    this.scope = scope
    this.jobId = jobId
    makeViewModel(this, { jobId: false, groupsChoice: observable.ref, methodsChoice: observable.ref, expandedIds: observable.ref })
    this.jobQuery = scope.query(massSearchQueries.detail(jobId))
    this.optionsQuery = scope.query(massSearchQueries.options)
    this.cmd = createCommands(scope, {
      run: MASS_SEARCH_COMMANDS.run,
      cancel: MASS_SEARCH_COMMANDS.cancel,
      retryItem: MASS_SEARCH_COMMANDS.retryItem,
    })
  }

  get job() { return this.jobQuery.data }
  get isLoading() { return this.jobQuery.isLoading }
  get isError() { return this.jobQuery.isError }
  get items() { return this.job?.items || [] }
  get groups() { return this.optionsQuery.data?.groups || [] }
  get searchMethods() { return this.optionsQuery.data?.searchMethods || [] }

  get title() { return this.job ? this.job.file_name || `Завдання #${this.job.id}` : 'Завдання' }
  get isRunning() { return POLLING_STATUSES.includes(this.job?.status) }
  get hasRunOnce() { return Boolean(this.job) && this.job.status !== 'draft' }
  get showProgress() {
    return this.isRunning || ['completed', 'completed_with_errors', 'cancelled'].includes(this.job?.status)
  }
  get progressPct() {
    const job = this.job
    return job?.items_count ? Math.round((job.processed_items_count / job.items_count) * 100) : 0
  }

  get selectedGroups() {
    if (this.groupsChoice) return this.groupsChoice
    const stored = this.job?.group_ids || []
    return this.groups.filter((g) => stored.includes(g.id))
  }

  get selectedMethods() {
    if (this.methodsChoice) return this.methodsChoice
    const stored = this.job?.search_method_ids || []
    const restored = this.searchMethods.filter((m) => stored.includes(m.id))
    return restored.length > 0 ? restored : this.searchMethods.filter((m) => m.caption === 'Basic')
  }

  setGroups(value) { this.groupsChoice = value || [] }
  setMethods(value) { this.methodsChoice = value || [] }

  get expandableIds() {
    return this.items.filter((item) => item.status === 'done' && (item.results?.length || 0) > 0).map((item) => item.id)
  }

  isExpanded(id) { return this.expandedIds.has(id) }
  toggleExpanded(id) {
    const next = new Set(this.expandedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    this.expandedIds = next
  }
  expandAll() { this.expandedIds = new Set(this.expandableIds) }
  collapseAll() { this.expandedIds = new Set() }

  isProcessing(item) { return this.isRunning && this.job.current_row_number === item.row }

  runSearch() {
    if (!this.job) return
    this.cmd.run.fire({
      jobId: this.job.id,
      groupIds: this.selectedGroups.map((g) => g.id),
      searchMethodIds: this.selectedMethods.map((m) => m.id),
    })
  }

  cancelSearch() {
    if (this.job) this.cmd.cancel.fire(this.job.id)
  }

  retryItem(itemId) {
    this.retryingItemId = itemId
    this.cmd.retryItem.run({ jobId: this.jobId, itemId }).catch(() => undefined).finally(() => this.clearRetrying())
  }

  clearRetrying() { this.retryingItemId = null }
}
