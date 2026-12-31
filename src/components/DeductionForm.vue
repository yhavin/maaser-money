<script setup>
  import { currencyOptions, recurringFrequencies, weekDays, monthDays } from '../utils/constants'
  import { ReceiptPercentIcon } from "@heroicons/vue/24/outline"


  const props = defineProps({
    newDeduction: Object,
    newSchedule: Object,
    deductionOpen: Boolean,
    userCurrency: String,
    invalidDeductionDescription: Boolean,
    invalidDeductionAmount: Boolean,
    invalidDeductionPercent: Boolean,
    invalidScheduleName: Boolean,
    invalidScheduleFrequency: Boolean,
    invalidScheduleDay: Boolean,
    isLoadingButton: Boolean
  })

  const emits = defineEmits(["setDeductionClosed", "handleSubmitDeduction"])

  const emitSetDeductionClosed = () => {
    emits("setDeductionClosed")
  }

  const emitHandleSubmitDeduction = () => {
    emits("handleSubmitDeduction")
  }

</script>

<template>
  <dialog :open="deductionOpen">
    <article>
      <header class="modal-header wrap-anywhere"><ReceiptPercentIcon class="modal-header-icon" />{{ newDeduction.description || "Deduction" }}</header>
      <form>
        <input v-model="newDeduction.description" placeholder="Description" :aria-invalid="invalidDeductionDescription">
        <small>Deductions are things like business expenses that lower how much income you need to pay ma’aser on</small>
        <input v-model.number="newDeduction.amount" placeholder="Amount" :aria-invalid="invalidDeductionAmount">
        <label>
          <input type="checkbox" v-model="newDeduction.conversion">
          Convert currency
        </label>
        <select v-if="newDeduction.conversion" v-model="newDeduction.baseCurrency" required>
          <option disabled value="" selected>Base currency</option>
          <option v-for="(currency, index) in currencyOptions" :key=index :disabled="currency === userCurrency">{{ currency }}</option>
        </select>
        <input v-model="newDeduction.percent" placeholder="%" :aria-invalid="invalidDeductionPercent">
        <small>How much ma’aser do you want to remove for this deduction?</small>
        <label>
          <input type="checkbox" v-model="newDeduction.recurring">
          Recurring
        </label>
        <input v-if="newDeduction.recurring" v-model="newSchedule.name" placeholder="Schedule name" :aria-invalid="invalidScheduleName">
        <div class="grid">
          <select v-if="newDeduction.recurring" v-model="newSchedule.frequency" :aria-invalid="invalidScheduleFrequency">
            <option v-for="(frequency, index) in recurringFrequencies" :key="index" :value="frequency.name">{{ frequency.label }}</option>
          </select>
          <select v-if="newDeduction.recurring && newSchedule.frequency == 'week'" v-model="newSchedule.dayOfWeek" :aria-invalid="invalidScheduleDay">
            <option v-for="(day, index) in weekDays" :value="index + 1">{{ day }}</option>
          </select>
          <select v-if="newDeduction.recurring && newSchedule.frequency == 'twoWeeks'" v-model="newSchedule.dayOfWeek" :aria-invalid="invalidScheduleDay">
            <option v-for="(day, index) in weekDays" :value="index + 1">{{ day }}</option>
          </select>
          <select v-if="newDeduction.recurring && newSchedule.frequency == 'month'" v-model="newSchedule.dayOfMonth" :aria-invalid="invalidScheduleDay">
            <option v-for="(day, index) in monthDays" :value="index + 1">{{ day }}</option>
          </select>
        </div>
        <label v-if="newDeduction.recurring && newSchedule.frequency">
          Repeat until
          <input v-if="newDeduction.recurring && newSchedule.frequency" type="date" v-model="newSchedule.endDate">
          <small>Leave blank to repeat forever</small>
        </label>
      </form>
      <footer>
          <a role="button" href="#" class="secondary outline" @click.prevent="emitSetDeductionClosed">Cancel</a>
          <a role="button" href="#" @click.prevent="emitHandleSubmitDeduction" :aria-busy="isLoadingButton">Save</a>
      </footer>
    </article>
  </dialog>
</template>

<style scoped>
  .modal-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .modal-header-icon {
    width: 1.25rem;
    height: 1.25rem;
    flex-shrink: 0;
    position: relative;
    top: -3px;
  }

  @media (prefers-color-scheme: dark) {
    .modal-header-icon {
      width: 1.25rem;
      height: 1.25rem;
    }
  }
</style>