<script setup lang="ts">
import { computed } from 'vue'
import { NAlert, NButton, NFormItem, NInput, NRadioButton, NRadioGroup } from 'naive-ui'

import { useBillingAccountForm } from '@/features/account/composables/use-billing-account-form'
import {
  BILLING_ID_ORIGIN_OPTIONS,
  BILLING_ID_TYPE_LABELS,
  billingAccountFieldValidators as v,
} from '@/features/account/constants/billing-account-form.schema'
import type { ICreateBillingAccountRequest } from '@/features/account/types/requests/billing-account.request'
import type { IBillingServerError } from '@/features/account/utils/billing-server-error'
import { fieldInput, fieldStatus } from '@/shared/utils/form.utils'

// The shared words for a document of another country speak to the buyer ("tu documento"). Here
// the organizer reads them, about someone else's document.
const FOREIGN_ID_PLACEHOLDER = 'Como aparece en el documento'
const FOREIGN_ID_HINT = 'Cédula, DNI, RUT u otro documento de identidad de su país.'

// The organizer corrects the billing data of an invoice. The panel keeps its own look: the
// client billing form has another one.
const props = withDefaults(
  defineProps<{
    initial: ICreateBillingAccountRequest
    submitLabel: string
    submitting?: boolean
    serverError?: IBillingServerError | null
  }>(),
  { serverError: null },
)

const emit = defineEmits<{
  submit: [request: ICreateBillingAccountRequest]
  cancel: []
}>()

const {
  form,
  idType,
  origin,
  idTypes,
  selectOrigin,
  selectIdType,
  idNumberError,
  alertError,
  idNumberValidator,
  idNumberPlaceholder: sharedPlaceholder,
  idNumberHint: sharedHint,
  idNumberInputMode,
} = useBillingAccountForm({
  mode: 'correct',
  needsConsent: false,
  prefill: { legalName: props.initial.legalName, email: props.initial.email },
  initial: props.initial,
  serverError: () => props.serverError,
  onSaved: () => {},
  onSubmit: (request) => emit('submit', request),
})

const idNumberPlaceholder = computed(() =>
  idType.value === 'foreign_id' ? FOREIGN_ID_PLACEHOLDER : sharedPlaceholder.value,
)
const idNumberHint = computed(() =>
  idType.value === 'foreign_id' ? FOREIGN_ID_HINT : sharedHint.value,
)
</script>

<template>
  <form
    class="billing-correction-form"
    @submit="
      (e) => {
        e.preventDefault()
        e.stopPropagation()
        form.handleSubmit()
      }
    "
  >
    <NFormItem label="¿De dónde es el documento?" required>
      <NRadioGroup
        :value="origin"
        size="medium"
        data-test="billing-id-origin"
        @update:value="selectOrigin"
      >
        <NRadioButton
          v-for="option in BILLING_ID_ORIGIN_OPTIONS"
          :key="option.value"
          :value="option.value"
          :label="option.label"
        />
      </NRadioGroup>
    </NFormItem>

    <NFormItem label="Tipo de identificación" required>
      <NRadioGroup
        :value="idType"
        size="medium"
        data-test="billing-id-type"
        @update:value="selectIdType"
      >
        <NRadioButton
          v-for="kind in idTypes"
          :key="kind"
          :value="kind"
          :label="BILLING_ID_TYPE_LABELS[kind]"
        />
      </NRadioGroup>
    </NFormItem>

    <form.Field
      name="idNumber"
      :validators="{ onBlur: idNumberValidator, onSubmit: idNumberValidator }"
    >
      <template v-slot="{ field }">
        <NFormItem
          label="Número"
          required
          v-bind="fieldStatus(field)"
          :validation-status="idNumberError ? 'error' : fieldStatus(field).validationStatus"
          :feedback="idNumberError ?? fieldStatus(field).feedback ?? idNumberHint"
        >
          <NInput
            data-test="billing-id-number"
            :placeholder="idNumberPlaceholder"
            :input-props="{
              inputmode: idNumberInputMode,
              autocomplete: 'off',
            }"
            v-bind="fieldInput(field)"
          />
        </NFormItem>
      </template>
    </form.Field>

    <form.Field name="legalName" :validators="{ onBlur: v.legalName, onSubmit: v.legalName }">
      <template v-slot="{ field }">
        <NFormItem label="Nombres y apellidos / razón social" required v-bind="fieldStatus(field)">
          <NInput data-test="billing-legal-name" v-bind="fieldInput(field)" />
        </NFormItem>
      </template>
    </form.Field>

    <form.Field name="email" :validators="{ onBlur: v.email, onSubmit: v.email }">
      <template v-slot="{ field }">
        <NFormItem label="Correo donde llega la factura" required v-bind="fieldStatus(field)">
          <NInput
            data-test="billing-email"
            :input-props="{ type: 'email', inputmode: 'email', autocomplete: 'email' }"
            v-bind="fieldInput(field)"
          />
        </NFormItem>
      </template>
    </form.Field>

    <form.Field name="address" :validators="{ onSubmit: v.address }">
      <template v-slot="{ field }">
        <NFormItem label="Dirección (opcional)" v-bind="fieldStatus(field)">
          <NInput data-test="billing-address" v-bind="fieldInput(field)" />
        </NFormItem>
      </template>
    </form.Field>

    <NAlert v-if="alertError" type="error" class="billing-correction-form__alert">
      {{ alertError }}
    </NAlert>

    <div class="billing-correction-form__actions">
      <NButton
        type="primary"
        size="large"
        block
        attr-type="submit"
        data-test="billing-submit"
        :loading="submitting"
      >
        {{ submitLabel }}
      </NButton>
      <NButton quaternary block @click="emit('cancel')">Cancelar</NButton>
    </div>
  </form>
</template>

<style scoped src="./billing-correction-form.css" />
