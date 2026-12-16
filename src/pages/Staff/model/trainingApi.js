import { apiFetch } from '../../../lib/api.js'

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
const toPayload = ({ name, startDate, endDate, company, contactPerson, userIds }) => ({
  name,
  start_date: startDate,
  end_date: endDate,
  company_id: company?.id ?? null,
  contact_person: contactPerson || null,
  user_ids: userIds,
})

export const createTraining = (data) =>
  apiFetch('/api/staff/trainings', { method: 'POST', body: toPayload(data) }).then(unwrap)

export const updateTraining = (trainingId, data) =>
  apiFetch(`/api/staff/trainings/${trainingId}`, { method: 'PATCH', body: toPayload(data) }).then(unwrap)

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
  remove: { mutationFn: deleteTraining, invalidate: allTrainings, success: 'Курс видалено', error: 'Не вдалося видалити курс' },
}
