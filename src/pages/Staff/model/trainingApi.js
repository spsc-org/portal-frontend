import { apiFetch } from '../../../lib/api.js'
import { apiErrorMessage } from '../../../shared/mvvm/commands.js'

// Реєстр "Навчання" (/staff/trainings) — бекенд routes/api/staff-training.php
// (Portal: App\Services\StaffTraining, doc/README.md). Місце проведення в коді/БД — `company`.

export const TRAINING_KEYS = {
  options: ['staff-trainings-options'],
  list: ['staff-trainings-list'],
}

const unwrap = (response) => response?.data

export const fetchTrainingOptions = () => apiFetch('/api/staff/trainings/options').then(unwrap)
export const fetchTrainings = () => apiFetch('/api/staff/trainings').then(unwrap)

/** Посилання на .xlsx з фільтрами таблиці (year=null → усі роки) — файл, тому URL для <a href>. */
export const trainingsExportUrl = ({ year, q }) => {
  const params = new URLSearchParams()
  if (year !== null && year !== undefined) params.set('year', String(year))
  if (q) params.set('q', q)
  const query = params.toString()
  return `/api/staff/trainings/export${query ? `?${query}` : ''}`
}

/** Нове місце проведення — одразу в довідник (бекенд: firstOrCreate за назвою). */
export const createTrainingCompany = (name) =>
  apiFetch('/api/staff/trainings/companies', { method: 'POST', body: { name } }).then(unwrap)

// PATCH синхронізує учасників повністю (sync) — завжди повний список user_ids.
// Дати — обидві або жодної (курс без дат = запланований з плану потоків).
const toPayload = ({ name, streamNumber, startDate, endDate, durationDays, studyForm, seats, company, contactPerson, userIds }) => ({
  name,
  stream_number: streamNumber ?? null,
  start_date: startDate ?? null,
  end_date: endDate ?? null,
  duration_days: durationDays ?? null,
  study_form: studyForm ?? null,
  seats: seats ?? null,
  company_id: company?.id ?? null,
  contact_person: contactPerson || null,
  user_ids: userIds,
})

export const createTraining = (data) =>
  apiFetch('/api/staff/trainings', { method: 'POST', body: toPayload(data) }).then(unwrap)

export const updateTraining = (trainingId, data) =>
  apiFetch(`/api/staff/trainings/${trainingId}`, { method: 'PATCH', body: toPayload(data) }).then(unwrap)

/**
 * Імпорт з Excel (план потоків або шаблон реєстру). dryRun — попередній перегляд:
 * той самий звіт ({ summary, rows[{ row, status, name, messages }] }), без збереження.
 */
export const importTrainings = ({ file, companyId, dryRun }) => {
  const form = new FormData()
  form.append('file', file)
  form.append('dry_run', dryRun ? '1' : '0')
  if (companyId) form.append('company_id', String(companyId))
  return apiFetch('/api/staff/trainings/import', { method: 'POST', body: form }).then(unwrap)
}

/** Порожній шаблон імпорту (.xlsx) — файл, тому URL для <a href>. */
export const TRAININGS_IMPORT_TEMPLATE_URL = '/api/staff/trainings/import/template'

export const deleteTraining = (trainingId) =>
  apiFetch(`/api/staff/trainings/${trainingId}`, { method: 'DELETE' })

export const trainingQueries = {
  options: { queryKey: TRAINING_KEYS.options, queryFn: fetchTrainingOptions, staleTime: Infinity },
  list: { queryKey: TRAINING_KEYS.list, queryFn: fetchTrainings },
}

// Після зміни курсу оновлюємо й options (довідник місць проведення).
const allTrainings = () => [TRAINING_KEYS.list, TRAINING_KEYS.options]

export const TRAINING_COMMANDS = {
  createCompany: {
    mutationFn: createTrainingCompany,
    invalidate: () => [TRAINING_KEYS.options],
    success: (company) => `Місце проведення «${company.name}» додано`,
    error: 'Не вдалося додати місце проведення',
  },
  create: { mutationFn: createTraining, invalidate: allTrainings, success: 'Курс додано', error: 'Не вдалося додати курс' },
  update: {
    mutationFn: ({ trainingId, ...data }) => updateTraining(trainingId, data),
    invalidate: allTrainings,
    success: 'Курс збережено',
    error: 'Не вдалося зберегти курс',
  },
  import: {
    mutationFn: importTrainings,
    // Попередній перегляд нічого не змінює — інвалідовувати й тостити лише справжній імпорт.
    invalidate: ({ dryRun }) => (dryRun ? [] : allTrainings()),
    // Помилку всього файлу (немає заголовків, порожній) модалка показує сама; інші — тостом.
    onErrorMessage: (error) => (error?.payload?.data?.error ? null : apiErrorMessage(error, 'Не вдалося обробити файл')),
  },
  remove: { mutationFn: deleteTraining, invalidate: allTrainings, success: 'Курс видалено', error: 'Не вдалося видалити курс' },
}
