<script setup>
  import { ref, onMounted, watch } from "vue"
  import { db, auth, clearLocalCache } from "../firebase.config.js"
  import { collection, addDoc, getDocs, query, where, doc, deleteDoc, updateDoc, arrayRemove } from "firebase/firestore"
  import { signOut } from "firebase/auth"
  import { currencyLanguages } from "../utils/constants"
  import { formatPercent, convertCurrency } from "../utils/functions.js"
  import { useCreateSchedule } from "../composables/recurring/useCreateSchedule.js"
  import { useRunRecurring } from "../composables/recurring/useRunRecurring.js"
  import { useCreateRecurringItems } from "../composables/recurring/useCreateRecurringItems.js"
  import { useTransactionsStore } from "../stores/transactions.js"
  import IncomeForm from "../components/IncomeForm.vue"
  import DeductionForm from "../components/DeductionForm.vue"
  import MaaserForm from "../components/MaaserForm.vue"
  import Balance from "../components/Balance.vue"
  import TransactionsTable from "../components/TransactionsTable.vue"
  import IncomeDetail from "../components/IncomeDetail.vue"
  import DeductionDetail from "../components/DeductionDetail.vue"
  import MaaserDetail from "../components/MaaserDetail.vue"
  import SchedulesTable from "../components/SchedulesTable.vue"
  import ScheduleDetail from "../components/ScheduleDetail.vue"
  import AddToHomeScreen from "../components/AddToHomeScreen.vue"
  import FooterActions from "../components/FooterActions.vue"
  import { BanknotesIcon, ReceiptPercentIcon, HeartIcon, ArrowLeftStartOnRectangleIcon } from "@heroicons/vue/24/outline"

  
  const isIOS = ref(false)
  const isSafari = ref(false)
  const isPWAInstalled = ref(false)
  
  const store = useTransactionsStore()

  onMounted(async () => {
    fetchUserInfo()
    store.setupListeners(userId)
    isIOS.value = /iPad|iPhone|iPod/.test(navigator.userAgent)
    isSafari.value = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
    const mediaQuery = window.matchMedia('(display-mode: standalone)')
    isPWAInstalled.value = mediaQuery.matches
    await useRunRecurring(userId, scheduleCollectionRef)
  })
  
  const logout = async () => {
    store.resetForLogout()
    await signOut(auth)
    try {
      await clearLocalCache()
    } catch (error) {
      console.error('Error clearing local cache:', error)
    }
    window.location.href = "/"
  }
  
  const incomeCollectionRef = collection(db, "income")
  const deductionCollectionRef = collection(db, "deductions")
  const maaserCollectionRef = collection(db, "maaser")
  const scheduleCollectionRef = collection(db, "schedules")
  const userCollectionRef = collection(db, "users")

  const userId = auth.currentUser.uid
  const userInfo = ref(null)
  const userLanguage = ref()
  const userCurrency = ref()

  const fetchUserInfo = async () => {
    const querySnapshot = await getDocs(
      query(userCollectionRef, where("uid", "==", userId))
    )
    userInfo.value = querySnapshot.docs[0].data()
    userLanguage.value = currencyLanguages[userInfo.value.currency]
    userCurrency.value = userInfo.value.currency
  }

  const isDropdownOpen = ref(false)

  const isLoadingButton = ref(false)

  watch(isLoadingButton, (newValue, oldValue) => {
    // Loading time get overriden by closing of form modal
    // The aria-busy loading wheel still shows for a small amount of time
    const loadingTime = 400
    if (newValue) {
      setTimeout(() => {
        isLoadingButton.value = false
      }, loadingTime)
    }
  })

  // Recurring
  const defaultSchedule = ({ endDate: null, frequency: null })
  const newSchedule = ref({ endDate: null, frequency: null })
  const invalidScheduleName = ref()
  const invalidScheduleFrequency = ref()
  const invalidScheduleDay = ref()

  const validateSchedule = () => {
    invalidScheduleName.value = !newSchedule.value.name || newSchedule.value.name.trim() === ""
    invalidScheduleFrequency.value = !newSchedule.value.frequency
    invalidScheduleDay.value = (["week", "twoWeeks"].includes(newSchedule.value.frequency) && !newSchedule.value.dayOfWeek) ||
      (newSchedule.value.frequency === "month" && !newSchedule.value.dayOfMonth)
    return !invalidScheduleName.value && !invalidScheduleFrequency.value && !invalidScheduleDay.value
  }

  const handleDeleteSchedule = async (schedule) => {
    isLoadingButton.value = true
    const scheduleRef = doc(scheduleCollectionRef, schedule.id)
    await updateDoc(scheduleRef, { active: false })
    closeScheduleModal()
  }

  const selectedSchedule = ref(null)
  const openScheduleModal = (schedule) => {
    selectedSchedule.value = schedule
  }
  const closeScheduleModal = () => {
    selectedSchedule.value = null
  }

  // Income
  const defaultIncome = { description: "", amount: null, date: null, percent: "10%", currency: null, conversion: false, baseCurrency: null, baseAmount: null, recurring: false, scheduleId: null, uid: null }
  const newIncome = ref({ description: "", amount: null, date: null, percent: "10%", currency: null, conversion: false, baseCurrency: null, baseAmount: null, recurring: false, scheduleId: null, uid: null })

  const incomeOpen = ref(false)

  const setIncomeOpen = () => {
    incomeOpen.value = true
    isDropdownOpen.value = false
  }

  const setIncomeClosed = () => {
    incomeOpen.value = false
    newIncome.value = { ... defaultIncome }
    newSchedule.value = { ...defaultSchedule }
    invalidIncomeDescription.value = null
    invalidIncomeAmount.value = null
    invalidIncomePercent.value = null
    invalidScheduleName.value = null
    invalidScheduleFrequency.value = null
    invalidScheduleDay.value = null
  }


  const handleSubmitIncome = async () => {
    if (newIncome.value.recurring && !validateSchedule()) return

    let amount
    if (newIncome.value.conversion) {
      amount = await convertCurrency(newIncome.value.amount, newIncome.value.baseCurrency, userCurrency.value)
    } else {
      amount = newIncome.value.amount
    }
    const income = { 
      description: newIncome.value.description, 
      amount: amount,
      date: new Date(),
      percent: formatPercent(newIncome.value.percent),
      currency: userInfo.value.currency,
      conversion: newIncome.value.conversion,
      baseCurrency: newIncome.value.conversion ? newIncome.value.baseCurrency : userCurrency.value,
      baseAmount: newIncome.value.amount,
      recurring: newIncome.value.recurring,
      frequency: null,
      scheduleId: null,
      uid: userId
    }
    if (validateIncome(income)) {
      isLoadingButton.value = true
      if (newIncome.value.recurring) {
        const createdSchedule = await useCreateSchedule("income", income, userId, newSchedule, scheduleCollectionRef)
        useCreateRecurringItems(createdSchedule).catch((error) => console.error("Recurring failed for new schedule:", error))
      } else {
        const docRef = await addDoc(incomeCollectionRef, income)
        console.log("Income added with ID:", docRef.id)
      }
      setIncomeClosed()
    }
  }

  const handleDeleteIncome = async (income) => {
    isLoadingButton.value = true
    const scheduleRef = income.scheduleId ? doc(scheduleCollectionRef, income.scheduleId) : null
    await deleteDoc(doc(incomeCollectionRef, income.id))
    if (scheduleRef) {
      await updateDoc(scheduleRef, { itemIds: arrayRemove(income.id) })
    }
    closeIncomeModal()
  }


  const selectedIncome = ref(null)
  const openIncomeModal = (income) => {
    selectedIncome.value = income
  }
  const closeIncomeModal = () => {
    selectedIncome.value = null
  }

  const invalidIncomeDescription = ref()
  const invalidIncomeAmount = ref()
  const invalidIncomePercent = ref()

  const validateIncome = (income) => {
    invalidIncomeDescription.value = income.description === null || income.description.trim() === ""
    invalidIncomeAmount.value = income.amount === null || typeof income.amount !== "number"
    invalidIncomePercent.value = !Number.isFinite(income.percent) || income.percent < 0
    return !invalidIncomeDescription.value && !invalidIncomeAmount.value && !invalidIncomePercent.value
  }

  // Deductions
  const defaultDeduction = { description: "", amount: null, date: null, percent: "10%", currency: null, conversion: false, baseCurrency: null, baseAmount: null, recurring: false, scheduleId: null, uid: null }
  const newDeduction = ref({ description: "", amount: null, date: null, percent: "10%", currency: null, conversion: false, baseCurrency: null, baseAmount: null, recurring: false, scheduleId: null, uid: null })
  
  const deductionOpen = ref(false)

  const setDeductionOpen = () => {
    deductionOpen.value = true
    isDropdownOpen.value = false
  }

  const setDeductionClosed = () => {
    deductionOpen.value = false
    newDeduction.value = { ...defaultDeduction }
    newSchedule.value = { ...defaultSchedule }
    invalidDeductionDescription.value = null
    invalidDeductionAmount.value = null
    invalidDeductionPercent.value = null
    invalidScheduleName.value = null
    invalidScheduleFrequency.value = null
    invalidScheduleDay.value = null
  }


  const handleSubmitDeduction = async () => {
    if (newDeduction.value.recurring && !validateSchedule()) return

    let amount
    if (newDeduction.value.conversion) {
      amount = await convertCurrency(newDeduction.value.amount, newDeduction.value.baseCurrency, userCurrency.value)
    } else {
      amount = newDeduction.value.amount
    }
    const deduction = { 
      description: newDeduction.value.description, 
      amount: amount,
      date: new Date(),
      percent: formatPercent(newDeduction.value.percent),
      currency: userInfo.value.currency,
      conversion: newDeduction.value.conversion,
      baseCurrency: newDeduction.value.conversion ? newDeduction.value.baseCurrency : userCurrency.value,
      baseAmount: newDeduction.value.amount,
      recurring: newDeduction.value.recurring,
      frequency: null,
      scheduleId: null,
      uid: userId
    }
    if (validateDeduction(deduction)) {
      isLoadingButton.value = true
      if (newDeduction.value.recurring) {
        const createdSchedule = await useCreateSchedule("deductions", deduction, userId, newSchedule, scheduleCollectionRef)
        useCreateRecurringItems(createdSchedule).catch((error) => console.error("Recurring failed for new schedule:", error))
      } else {
        const docRef = await addDoc(deductionCollectionRef, deduction)
        console.log("Deduction added with ID:", docRef.id)
      }
      setDeductionClosed()
    }
  }

  const handleDeleteDeduction = async (deduction) => {
    isLoadingButton.value = true
    const scheduleRef = deduction.scheduleId ? doc(scheduleCollectionRef, deduction.scheduleId) : null
    await deleteDoc(doc(deductionCollectionRef, deduction.id))
    if (scheduleRef) {
      await updateDoc(scheduleRef, { itemIds: arrayRemove(deduction.id) })
    }
    closeDeductionModal()
  }


  const selectedDeduction = ref(null)
  const openDeductionModal = (deduction) => {
    selectedDeduction.value = deduction
  }
  const closeDeductionModal = () => {
    selectedDeduction.value = null
  }

  const invalidDeductionDescription = ref()
  const invalidDeductionAmount = ref()
  const invalidDeductionPercent = ref()

  const validateDeduction = (deduction) => {
    invalidDeductionDescription.value = deduction.description === null || deduction.description.trim() === ""
    invalidDeductionAmount.value = deduction.amount === null || typeof deduction.amount !== "number"
    invalidDeductionPercent.value = !Number.isFinite(deduction.percent) || deduction.percent < 0
    return !invalidDeductionDescription.value && !invalidDeductionAmount.value && !invalidDeductionPercent.value
  }

  // Ma’aser
  const defaultMaaser = { description: "", amount: null, date: null, taxDeductible: false, currency: null, conversion: false, baseCurrency: null, baseAmount: null, recurring: false, frequency: null, scheduleId: null, uid: null }
  const newMaaser = ref({ description: "", amount: null, date: null, taxDeductible: false, currency: null, conversion: false, baseCurrency: null, baseAmount: null, recurring: false, frequency: null, scheduleId: null, uid: null })
  

  const maaserOpen = ref(false)

  const setMaaserOpen = () => {
    maaserOpen.value = true
    isDropdownOpen.value = false
  }

  const setMaaserClosed = () => {
    maaserOpen.value = false
    newMaaser.value = { ...defaultMaaser }
    newSchedule.value = { ...defaultSchedule }
    invalidMaaserDescription.value = null
    invalidMaaserAmount.value = null
    invalidScheduleName.value = null
    invalidScheduleFrequency.value = null
    invalidScheduleDay.value = null
  }

  const handleSubmitMaaser = async () => {
    if (newMaaser.value.recurring && !validateSchedule()) return

    let amount
    if (newMaaser.value.conversion) {
      amount = await convertCurrency(newMaaser.value.amount, newMaaser.value.baseCurrency, userCurrency.value)
    } else {
      amount = newMaaser.value.amount
    }
    const maaser = { 
      description: newMaaser.value.description, 
      amount: amount,
      date: new Date(),
      taxDeductible: newMaaser.value.taxDeductible,
      currency: userInfo.value.currency,
      conversion: newMaaser.value.conversion,
      baseCurrency: newMaaser.value.conversion ? newMaaser.value.baseCurrency : userCurrency.value,
      baseAmount: newMaaser.value.amount,
      recurring: newMaaser.value.recurring,
      frequency: null,
      scheduleId: null,
      uid: userId
    }
    if (validateMaaser(maaser)) {
      isLoadingButton.value = true
      if (newMaaser.value.recurring) {
        const createdSchedule = await useCreateSchedule("maaser", maaser, userId, newSchedule, scheduleCollectionRef)
        useCreateRecurringItems(createdSchedule).catch((error) => console.error("Recurring failed for new schedule:", error))
      } else {
        const docRef = await addDoc(maaserCollectionRef, maaser)
        console.log("Ma’aser added with ID:", docRef.id)
      }
      setMaaserClosed()
    }
  }

  const handleDeleteMaaser = async (maaser) => {
    isLoadingButton.value = true
    const scheduleRef = maaser.scheduleId ? doc(scheduleCollectionRef, maaser.scheduleId) : null
    await deleteDoc(doc(maaserCollectionRef, maaser.id))
    if (scheduleRef) {
      await updateDoc(scheduleRef, { itemIds: arrayRemove(maaser.id) })
    }
    closeMaaserModal()
  }


  const selectedMaaser = ref(null)
  const openMaaserModal = (maaser) => {
    selectedMaaser.value = maaser
  }
  const closeMaaserModal = () => {
    selectedMaaser.value = null
  }

  const invalidMaaserDescription = ref()
  const invalidMaaserAmount = ref()
  
  const validateMaaser = (maaser) => {
    invalidMaaserDescription.value = maaser.description === null || maaser.description.trim() === ""
    invalidMaaserAmount.value = maaser.amount === null || typeof maaser.amount !== "number"
    return !invalidMaaserDescription.value && !invalidMaaserAmount.value
  }

  const scrollToHere = ref()
  const scrollToTarget = () => {
    scrollToHere.value.scrollIntoView({ behavior: "smooth" })
  }

</script>

<template>
  <nav class="container">
    <ul>
      <li class="nav-logo-desktop">
        <img href="#" src="/img/icons/logo-circle.png">
      </li>
      <li>
        <details role="list">
          <summary aria-haspopup="listbox" role="link">{{ auth.currentUser.email }}</summary>
          <ul role="listbox">
            <li><button class="secondary outline list" @click="logout"><ArrowLeftStartOnRectangleIcon style="width: 1em; vertical-align: middle; margin-right: 0.4em;" /> Log out</button></li>
          </ul>
        </details>
      </li>
    </ul>
    <ul>
      <li dir="rtl">
        <details role="list">
          <summary aria-haspopup="listbox" role="button" @click="isDropdownOpen = true">&#65291;</summary>
          <ul role="listbox" v-show="isDropdownOpen">
            <li><button class="secondary outline list" @click="setIncomeOpen"><BanknotesIcon class="dropdown-icon" /> Income</button></li>
            <li><button class="secondary outline list" @click="setDeductionOpen"><ReceiptPercentIcon class="dropdown-icon" /> Deduction</button></li>
            <li><button class="secondary outline list" @click="setMaaserOpen"><HeartIcon class="dropdown-icon" /> Donation</button></li>
          </ul>
        </details>
      </li>
    </ul>
  </nav>
  <main class="container">

    <IncomeForm 
      :newIncome="newIncome"
      :newSchedule="newSchedule"
      :incomeOpen="incomeOpen"
      :userCurrency="userCurrency"
      :invalidIncomeDescription="invalidIncomeDescription"
      :invalidIncomeAmount="invalidIncomeAmount"
      :invalidIncomePercent="invalidIncomePercent"
      :invalidScheduleName="invalidScheduleName"
      :invalidScheduleFrequency="invalidScheduleFrequency"
      :invalidScheduleDay="invalidScheduleDay"
      :isLoadingButton="isLoadingButton"
      @setIncomeClosed="setIncomeClosed"
      @handleSubmitIncome="handleSubmitIncome"
    />

    <DeductionForm
      :newDeduction="newDeduction"
      :newSchedule="newSchedule"
      :deductionOpen="deductionOpen"
      :userCurrency="userCurrency"
      :invalidDeductionDescription="invalidDeductionDescription"
      :invalidDeductionAmount="invalidDeductionAmount"
      :invalidDeductionPercent="invalidDeductionPercent"
      :invalidScheduleName="invalidScheduleName"
      :invalidScheduleFrequency="invalidScheduleFrequency"
      :invalidScheduleDay="invalidScheduleDay"
      :isLoadingButton="isLoadingButton"
      @setDeductionClosed="setDeductionClosed"
      @handleSubmitDeduction="handleSubmitDeduction"
    />

    <MaaserForm
      :newMaaser="newMaaser"
      :newSchedule="newSchedule"
      :maaserOpen="maaserOpen"
      :userCurrency="userCurrency"
      :invalidMaaserDescription="invalidMaaserDescription"
      :invalidMaaserAmount="invalidMaaserAmount"
      :invalidScheduleName="invalidScheduleName"
      :invalidScheduleFrequency="invalidScheduleFrequency"
      :invalidScheduleDay="invalidScheduleDay"
      :isLoadingButton="isLoadingButton"
      @setMaaserClosed="setMaaserClosed"
      @handleSubmitMaaser="handleSubmitMaaser"
    />

    <Balance
      :userInfo="userInfo"
      :userLanguage="userLanguage"
      :userCurrency="userCurrency"
      :totalIncome="store.totalIncome"
      :totalDeductions="store.totalDeductions"
      :totalMaaser="store.totalMaaser"
      :maaserDue="store.maaserDue"
      :totalTaxDeductible="store.totalTaxDeductible"
      @scrollToTarget="scrollToTarget"
    />

    <TransactionsTable
      :userInfo="userInfo"
      :userLanguage="userLanguage"
      :userCurrency="userCurrency"
      :incomes="store.incomes"
      :deductions="store.deductions"
      :maasers="store.maasers"
      @openIncomeModal="openIncomeModal"
      @openDeductionModal="openDeductionModal"
      @openMaaserModal="openMaaserModal"
    />

    <IncomeDetail
      :userLanguage="userLanguage"
      :userCurrency="userCurrency"
      :selectedIncome="selectedIncome"
      :isLoadingButton="isLoadingButton"
      @closeIncomeModal="closeIncomeModal"
      @handleDeleteIncome="handleDeleteIncome"
    />

    <DeductionDetail
      :userLanguage="userLanguage"
      :userCurrency="userCurrency"
      :selectedDeduction="selectedDeduction"
      :isLoadingButton="isLoadingButton"
      @closeDeductionModal="closeDeductionModal"
      @handleDeleteDeduction="handleDeleteDeduction"
    />

    <MaaserDetail
      :userLanguage="userLanguage"
      :userCurrency="userCurrency"
      :selectedMaaser="selectedMaaser"
      :isLoadingButton="isLoadingButton"
      @closeMaaserModal="closeMaaserModal"
      @handleDeleteMaaser="handleDeleteMaaser"
    />

    <div v-if="store.schedules?.length > 0">
      <SchedulesTable
        :userInfo="userInfo"
        :userLanguage="userLanguage"
        :userCurrency="userCurrency"
        :schedules="store.schedules"
        @openScheduleModal="openScheduleModal"
      />
    </div>

    <ScheduleDetail
      :userLanguage="userLanguage"
      :userCurrency="userCurrency"
      :selectedSchedule="selectedSchedule"
      :isLoadingButton="isLoadingButton"
      @closeScheduleModal="closeScheduleModal"
      @handleDeleteSchedule="handleDeleteSchedule"
    />

    <div v-if="!isPWAInstalled && isIOS && isSafari">
      <AddToHomeScreen />
    </div>

    <footer class="app-footer">
      <FooterActions />
    </footer>
  </main>
</template>

<style scoped>
  a, td {
    cursor: pointer;
  }

  .app-footer {
    margin: 2rem 0;
  }

  .title {
    display: flex;
    justify-content: center;
  }

  @media (max-width: 767px) {
    .title-group {
      display: none;
    }
  }

  .list {
    border: none;
    text-align: left;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    direction: ltr;
    padding: 0.4rem 0.75rem;
    width: 100%;
  }

  .dropdown-icon {
    width: 1.1rem;
    height: 1.1rem;
    flex-shrink: 0;
    position: relative;
    top: -3px;
  }

  details {
    margin: 0px!important
  }

  @media (prefers-color-scheme: dark) {
    .secondary {
      color: white;
    }

    .secondary:hover {
      background-color: #2a3e4e;
      color: white;
    }

    .dropdown-icon {
      width: 1.1rem;
      height: 1.1rem;
    }
  }

  .nav-logo-desktop {
    width: 20%;
    height: auto;
    display: block;
    margin-left: 3%;
    margin-right: 2%;
    padding-left: 0px;
  }

@media (max-width: 767px) {
  .nav-logo-desktop {
    display: none;
  }
}


.partner-header {
  margin-bottom: 12px;
}

@media (max-width: 767px) {
  .partner-header {
    padding: 0px;
  }
}
.partner-card {
  margin-bottom: 0px;
}

.partner-footer {
  margin-top: 12px;
}

</style>