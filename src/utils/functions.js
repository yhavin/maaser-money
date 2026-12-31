export const formatPercent = (number) => {
  let text = number.trim()

  if (text.endsWith("%")) {
    text = text.slice(0, -1)
  }

  if (text.trim() === "") {
    return NaN
  }

  return Number(text) / 100
}

export const convertCurrency = async (amount, baseCurrency, convertCurrency, date="latest") => {
  // Convert provided date to required YYYY-MM-DD format for API call
  if (date !== "latest") {
    date = new Date(date.getTime() - (date.getTimezoneOffset() * 60000)).toISOString().split("T")[0];
  } 

  const host = "https://api.frankfurter.dev"
  try {
    const response = await fetch(`${host}/v1/${date}?amount=${amount}&from=${baseCurrency}&to=${convertCurrency}`)
    const data = await response.json()
    const convertedAmount = data.rates[convertCurrency]
    return Number(convertedAmount.toFixed(2))
  } catch (error) {
    console.error(error)
  }
}

export const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

export const parseDateInput = (value) => {
  if (!value) return null
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

const toLocalDay = (value) => {
  if (!value) return null
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value)
  const day = startOfDay(date)
  if (date.getHours() >= 12) day.setDate(day.getDate() + 1)
  return day
}

const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

const getWeekdayOnOrAfter = (from, weekday) => addDays(from, (weekday - from.getDay() + 7) % 7)

const monthlyDate = (year, month, dayOfMonth) => {
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(dayOfMonth, lastDayOfMonth))
}

const getWeekday = (schedule, startDay) => schedule.dayOfWeek ? schedule.dayOfWeek - 1 : startDay.getDay()
const getDayOfMonth = (schedule, startDay) => schedule.dayOfMonth || startDay.getDate()

const firstOccurrence = (schedule, startDay) => {
  switch (schedule.frequency) {
    case "day":
      return startDay
    case "week":
    case "twoWeeks":
      return getWeekdayOnOrAfter(startDay, getWeekday(schedule, startDay))
    case "month": {
      const dom = getDayOfMonth(schedule, startDay)
      const thisMonth = monthlyDate(startDay.getFullYear(), startDay.getMonth(), dom)
      return thisMonth >= startDay ? thisMonth : monthlyDate(startDay.getFullYear(), startDay.getMonth() + 1, dom)
    }
    default:
      return null
  }
}

const nextOccurrence = (schedule, previousDay, startDay) => {
  switch (schedule.frequency) {
    case "day":
      return addDays(previousDay, 1)
    case "week":
      return getWeekdayOnOrAfter(addDays(previousDay, 1), getWeekday(schedule, startDay))
    case "twoWeeks":
      return getWeekdayOnOrAfter(addDays(previousDay, 8), getWeekday(schedule, startDay))
    case "month": {
      const dom = getDayOfMonth(schedule, startDay)
      const thisMonth = monthlyDate(previousDay.getFullYear(), previousDay.getMonth(), dom)
      return thisMonth > previousDay ? thisMonth : monthlyDate(previousDay.getFullYear(), previousDay.getMonth() + 1, dom)
    }
    default:
      return null
  }
}

export const getDueDates = (schedule, now = new Date()) => {
  const startDay = toLocalDay(schedule.startDate)
  const endDay = toLocalDay(schedule.endDate)
  const today = startOfDay(now)

  const cutoffDay = endDay && endDay < today ? endDay : today

  const lastRepeatedDay = toLocalDay(schedule.lastRepeatedDate)

  const isNewSchedule = !lastRepeatedDay || (!schedule.itemIds?.length && lastRepeatedDay.getTime() === startDay.getTime())

  const dueDates = []

  let day = isNewSchedule ? firstOccurrence(schedule, startDay) : nextOccurrence(schedule, lastRepeatedDay, startDay)

  while (day && day <= cutoffDay) {
    dueDates.push(day)
    day = nextOccurrence(schedule, day, startDay)
  }

  return dueDates
}

export const isScheduleFinished = (schedule, now = new Date()) => {
  const endDay = toLocalDay(schedule.endDate)
  return endDay !== null && startOfDay(now) >= endDay
}