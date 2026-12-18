import { apiFetch } from '../../../lib/api.js'

// Масовий пошук (/mass-search) — бекенд routes/api/mass-search.php
// (Portal: App\Http\Controllers\Api\MassSearch\MassSearchJobController, app/Services/MassSearch/doc/README.md).
// Кожен користувач бачить лише власні завдання (MassSearchJobPolicy).

export const MASS_SEARCH_KEYS = {
  options: ['mass-search-options'],
  list: ['mass-search-jobs'],
  detail: (jobId) => ['mass-search-jobs', jobId],
}

const unwrap = (response) => response?.data

/** Власний словник сторінки (групи датасетів + методи пошуку), не /api/consolidated-data/options. */
export const fetchMassSearchOptions = () => apiFetch('/api/mass-search/options').then(unwrap)
export const fetchMassSearchJobs = () => apiFetch('/api/mass-search/jobs').then(unwrap)
export const fetchMassSearchJob = (jobId) => apiFetch(`/api/mass-search/jobs/${jobId}`).then(unwrap)

export const deleteMassSearchJob = (jobId) => apiFetch(`/api/mass-search/jobs/${jobId}`, { method: 'DELETE' })

// groupIds/searchMethodIds — "сирі" ID (ключі груп, числові ID методів).
// Порожньо = дефолт бекенду (усі датасети / лише 'basic').
export const runMassSearchJobSearch = (jobId, { groupIds = [], searchMethodIds = [] } = {}) =>
  apiFetch(`/api/mass-search/jobs/${jobId}/search`, {
    method: 'POST',
    body: { group_ids: groupIds, search_method_ids: searchMethodIds },
  }).then(unwrap)

export const cancelMassSearchJobSearch = (jobId) =>
  apiFetch(`/api/mass-search/jobs/${jobId}/cancel`, { method: 'POST' }).then(unwrap)

export const retryMassSearchJobItem = ({ jobId, itemId }) =>
  apiFetch(`/api/mass-search/jobs/${jobId}/items/${itemId}/search`, { method: 'POST' }).then(unwrap)

// Файли — посилання для <a href> (той самий origin, /api проксується).
export const massSearchJobExportUrl = (jobId) => `/api/mass-search/jobs/${jobId}/export`
export const massSearchImportTemplateUrl = '/api/mass-search/import/template'

export const previewMassSearchImport = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return apiFetch('/api/mass-search/import/preview', { method: 'POST', body: formData }).then(unwrap)
}

const IMPORT_FIELDS = [
  'row',
  'entity_type',
  'name_ukrainian',
  'name_russian',
  'name_latin',
  'birth_date',
  'person_identifier_codes',
  'person_passports',
  'organization_reg_codes',
  'organization_tax_codes',
]

export const commitMassSearchImport = ({ rows, fileName }) =>
  apiFetch('/api/mass-search/import/commit', {
    method: 'POST',
    body: {
      file_name: fileName,
      rows: rows.map((row) => Object.fromEntries(IMPORT_FIELDS.map((key) => [key, row[key]]))),
    },
  }).then(unwrap)

// Поки завдання в черзі/виконується — опитуємо що 2 с (прогрес по рядках наживо);
// зупиняється само, щойно статус стає кінцевим.
export const POLLING_STATUSES = ['queued', 'running']

export const massSearchQueries = {
  options: { queryKey: MASS_SEARCH_KEYS.options, queryFn: fetchMassSearchOptions, staleTime: Infinity },
  list: { queryKey: MASS_SEARCH_KEYS.list, queryFn: fetchMassSearchJobs },
  detail: (jobId) => ({
    queryKey: MASS_SEARCH_KEYS.detail(jobId),
    queryFn: () => fetchMassSearchJob(jobId),
    refetchInterval: (query) => (POLLING_STATUSES.includes(query.state.data?.status) ? 2000 : false),
  }),
}

/** Відповідь run/cancel — завдання без items: домішуємо в кеш, не чекаючи наступного опитування. */
const mergeJob = (job, scope) => {
  scope.queryClient.setQueryData(MASS_SEARCH_KEYS.detail(job.id), (prev) => (prev ? { ...prev, ...job } : prev))
}

export const MASS_SEARCH_COMMANDS = {
  preview: { mutationFn: previewMassSearchImport, error: 'Не вдалося розпізнати файл' },
  commit: {
    mutationFn: commitMassSearchImport,
    invalidate: () => [MASS_SEARCH_KEYS.list],
    success: 'Завдання створено',
    error: 'Не вдалося створити завдання',
  },
  run: {
    mutationFn: ({ jobId, groupIds, searchMethodIds }) => runMassSearchJobSearch(jobId, { groupIds, searchMethodIds }),
    onSuccess: (job, _vars, scope) => mergeJob(job, scope),
    invalidate: () => [MASS_SEARCH_KEYS.list],
    success: 'Пошук запущено',
    error: 'Не вдалося запустити пошук',
  },
  cancel: {
    mutationFn: cancelMassSearchJobSearch,
    onSuccess: (job, _vars, scope) => mergeJob(job, scope),
    success: 'Зупинку запущено — завершиться після поточного чанку',
    error: 'Не вдалося зупинити пошук',
  },
  retryItem: {
    mutationFn: retryMassSearchJobItem,
    invalidate: ({ jobId }) => [MASS_SEARCH_KEYS.detail(jobId)],
    success: 'Рядок перевірено заново',
    error: 'Не вдалося перезапустити пошук для рядка',
  },
  remove: {
    mutationFn: deleteMassSearchJob,
    invalidate: () => [MASS_SEARCH_KEYS.list],
    success: 'Завдання видалено',
    error: 'Не вдалося видалити завдання',
  },
}
