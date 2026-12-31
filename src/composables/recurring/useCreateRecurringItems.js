import { db } from "../../firebase.config.js"
import { collection, doc, writeBatch, arrayUnion } from "firebase/firestore"
import { convertCurrency, getDueDates, isScheduleFinished } from "../../utils/functions.js"

const MAX_ITEMS_PER_RUN = 499

export const useCreateRecurringItems = async (schedule) => {
  const collectionRef = collection(db, schedule.type)
  const scheduleRef = doc(db, "schedules", schedule.id)

  const allDueDates = getDueDates(schedule)
  const dueDates = allDueDates.slice(0, MAX_ITEMS_PER_RUN)

  const items = []
  for (const date of dueDates) {
    let amount = schedule.prototype.amount
    if (schedule.prototype.conversion) {
      amount = await convertCurrency(schedule.prototype.baseAmount, schedule.prototype.baseCurrency, schedule.prototype.currency, date)
    }

    if (amount === undefined) break

    items.push({ ...schedule.prototype, date, amount, scheduleId: schedule.id, scheduleName: schedule.name })
  }

  const finished = isScheduleFinished(schedule) && items.length === allDueDates.length

  if (!items.length && !finished) return

  const batch = writeBatch(db)
  const itemIds = []
  for (const item of items) {
    const itemRef = doc(collectionRef)
    batch.set(itemRef, item)
    itemIds.push(itemRef.id)
  }

  const scheduleUpdate = {}
  if (items.length) {
    scheduleUpdate.lastRepeatedDate = items.at(-1).date
    scheduleUpdate.itemIds = arrayUnion(...itemIds)
  }
  if (finished) scheduleUpdate.active = false
  batch.update(scheduleRef, scheduleUpdate)

  await batch.commit()
}