const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit',
  minute: '2-digit',
})

const weekdayFormatter = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'short',
})

const shortDateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

export const formatDate = (iso) => (iso ? dateFormatter.format(new Date(iso)) : '')

export const formatTime = (iso) => (iso ? timeFormatter.format(new Date(iso)) : '')

export const formatWeekday = (iso) => (iso ? weekdayFormatter.format(new Date(iso)) : '')

export const formatDateTime = (iso) => (iso ? shortDateTimeFormatter.format(new Date(iso)) : '')

export const formatPrice = (value) => `${Number(value || 0).toLocaleString('ru-RU')} ₽`

export const formatDuration = (minutes) => {
  const value = Number(minutes || 0)
  const hours = Math.floor(value / 60)
  const rest = value % 60

  if (hours === 0) return `${rest} мин`
  if (rest === 0) return `${hours} ч`
  return `${hours} ч ${rest} мин`
}
