import { addDays, parseISO } from 'date-fns'

// Друга "доріжка" рядка календаря — довідкові підстави поверх основної
// зайнятості: оверлей-заявки (`absence_types[].is_overlay` — "Курси та
// навчання", "Виїзд за межі гарнізону") і курси реєстру "Навчання"
// (`row.trainings`, бекенд StaffAttendanceService::trainingsByUser()).
// Вони можуть перетинатися між собою (два курси одночасно, курс + виїзд),
// тож доріжку ділимо на відрізки зі сталим набором підстав — кожен відрізок
// рендериться однією смужкою, а всі його підстави видно в підказці.

export const TRAININGS_PATH = '/staff/trainings'
export const trainingHref = (trainingId) => `${TRAININGS_PATH}?training=${trainingId}`

const startOfToday = () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

/**
 * Кінець відсутності для відображення: незакрита заявка тягнеться до
 * сьогодні, а майбутня незакрита — один день (так само, як основний бар).
 */
export function absenceEndDate(absence, today = startOfToday()) {
  const start = parseISO(absence.start_date)
  if (absence.end_date) return parseISO(absence.end_date)
  return start > today ? start : today
}

/** Елементи доріжки рядка: оверлей-заявки + курси реєстру. */
export function laneItems(row, overlayTypeSlugs, getTypeColor) {
  const today = startOfToday()
  const absences = row.absences
    .filter((abs) => overlayTypeSlugs.has(abs.type_slug))
    .map((abs) => ({
      kind: 'absence',
      key: `absence-${abs.id}`,
      start: parseISO(abs.start_date),
      end: absenceEndDate(abs, today),
      color: getTypeColor(abs.type_slug),
      pending: abs.status_slug === 'pending',
      absence: abs,
    }))
  const trainings = (row.trainings || []).map((training) => ({
    kind: 'training',
    key: `training-${training.id}`,
    start: parseISO(training.start_date),
    end: parseISO(training.end_date),
    color: getTypeColor('training_courses'),
    pending: false,
    training,
  }))
  return [...absences, ...trainings]
}

/**
 * Відрізки [start, end] (дні включно, обрізані періодом календаря), на яких
 * набір активних елементів сталий і непорожній.
 */
export function laneSegments(items, interval) {
  const clipped = items
    .map((item) => ({
      item,
      start: item.start < interval.start ? interval.start : item.start,
      end: item.end > interval.end ? interval.end : item.end,
    }))
    .filter(({ start, end }) => start <= end)
  if (clipped.length === 0) return []

  const bounds = [...new Set(clipped.flatMap(({ start, end }) => [start.getTime(), addDays(end, 1).getTime()]))]
    .sort((a, b) => a - b)

  const segments = []
  for (let i = 0; i < bounds.length - 1; i++) {
    const from = new Date(bounds[i])
    const active = clipped.filter(({ start, end }) => start <= from && end >= from).map(({ item }) => item)
    if (active.length === 0) continue
    segments.push({ start: from, end: addDays(new Date(bounds[i + 1]), -1), items: active })
  }
  return segments
}

/** "2 підстави", "5 підстав", "21 підстава". */
export function groundsLabel(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} підстава`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} підстави`
  return `${count} підстав`
}
