import { getDocs, query, where } from "firebase/firestore"
import { useCreateRecurringItems } from "./useCreateRecurringItems.js"

let isRunning = false

export const useRunRecurring = async (userId, scheduleCollectionRef) => {
  if (isRunning) {
    console.log("Recurring already running, skipping")
    return
  }
  isRunning = true

  try {
    console.log("Running recurring...")
    const querySnapshot = await getDocs(
      query(scheduleCollectionRef, where("uid", "==", userId), where("active", "==", true))
    )
    const fetchedSchedules = []
    querySnapshot.forEach((doc) => {
      fetchedSchedules.push({ id: doc.id, ...doc.data() })
    })

    if (!fetchedSchedules.length) {
      console.log("No recurring")
    }

    for (const schedule of fetchedSchedules) {
      console.log(`Schedule ID: ${schedule.id}, Collection: ${schedule.type}`)
      try {
        await useCreateRecurringItems(schedule)
      } catch (error) {
        console.error(`Recurring failed for schedule ${schedule.id}:`, error)
      }
    }
  } catch (error) {
    console.error("Recurring failed:", error)
  } finally {
    isRunning = false
  }
}