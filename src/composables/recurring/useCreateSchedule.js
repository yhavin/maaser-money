import { collection, addDoc, getDocs, query, where, orderBy, doc, deleteDoc, updateDoc, arrayUnion } from "firebase/firestore"
import { startOfDay, parseDateInput } from "../../utils/functions.js"


export const useCreateSchedule = async (collectionName, prototype, userId, defaultSchedule, newSchedule, scheduleCollectionRef) => {
  newSchedule.value = {
    type: collectionName,
    name: newSchedule.value.name,
    startDate: startOfDay(prototype.value.date),
    endDate: parseDateInput(newSchedule.value.endDate),
    frequency: newSchedule.value.frequency, 
    dayOfMonth: newSchedule.value.dayOfMonth || null,
    dayOfWeek: newSchedule.value.dayOfWeek || null,
    lastRepeatedDate: null,
    prototype: prototype.value,
    itemIds: [],
    active: true,
    uid: userId
  }

  const docRef = await addDoc(scheduleCollectionRef, newSchedule.value)
  console.log(`Schedule created with ID: ${docRef.id}, Collection: ${collectionName}`)
  await updateDoc(docRef, { "prototype.scheduleId": docRef.id })
  
  const createdSchedule = { id: docRef.id, ...newSchedule.value }
  newSchedule.value = { ...defaultSchedule }
  
  return createdSchedule
}
