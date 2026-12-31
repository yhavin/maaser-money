import { collection, addDoc, getDocs, query, where, orderBy, doc, deleteDoc, updateDoc, arrayUnion } from "firebase/firestore"
import { startOfDay, parseDateInput } from "../../utils/functions.js"


export const useCreateSchedule = async (collectionName, prototype, userId, newSchedule, scheduleCollectionRef) => {
  const schedule = {
    type: collectionName,
    name: newSchedule.value.name,
    startDate: startOfDay(prototype.date),
    endDate: parseDateInput(newSchedule.value.endDate),
    frequency: newSchedule.value.frequency, 
    dayOfMonth: newSchedule.value.dayOfMonth || null,
    dayOfWeek: newSchedule.value.dayOfWeek || null,
    lastRepeatedDate: null,
    prototype: prototype,
    itemIds: [],
    active: true,
    uid: userId
  }

  const docRef = await addDoc(scheduleCollectionRef, schedule)
  console.log(`Schedule created with ID: ${docRef.id}, Collection: ${collectionName}`)
  await updateDoc(docRef, { "prototype.scheduleId": docRef.id })
  
  const createdSchedule = { id: docRef.id, ...schedule }
  
  return createdSchedule
}
