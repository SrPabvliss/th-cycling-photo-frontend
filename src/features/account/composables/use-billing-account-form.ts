import { computed, ref, shallowRef, watch } from 'vue'
import { useForm } from '@tanstack/vue-form'

import {
  ID_NUMBER_FORMAT_MESSAGES,
  ID_NUMBER_HINTS,
  ID_NUMBER_PLACEHOLDERS,
  type IBillingAccountFormData,
} from '../constants/billing-account-form.schema'
import type { ICreateBillingAccountRequest } from '../types/requests/billing-account.request'
import type { BillingIdType } from '../types/responses/billing-account.response'
import {
  defaultIdTypeOfCountry,
  defaultIdTypeOfOrigin,
  idTypesOfOrigin,
  isWellFormedIdNumber,
  normalizeIdNumber,
  originOfIdType,
  type BillingIdOrigin,
} from '../utils/billing-identification'
import {
  identificationMessageOf,
  readBillingServerError,
  type IBillingServerError,
} from '../utils/billing-server-error'
import { useCreateBillingAccount } from './mutations/use-create-billing-account'
import { useRecordInvoiceConsent } from './mutations/use-record-invoice-consent'

/** create: saves a new account. correct and edit: hand the request to whoever asked. */
export type BillingFormMode = 'create' | 'correct' | 'edit'

export interface IBillingAccountFormOptions {
  mode: BillingFormMode
  needsConsent: boolean
  prefill: { legalName: string; email: string }
  initial?: ICreateBillingAccountRequest
  /** ISO code of the buyer's country, once known. Only a form with no `initial` reads it. */
  defaultCountryIso?: () => string | null | undefined
  serverError: () => IBillingServerError | null | undefined
  onSaved: (id: string) => void
  onSubmit: (request: ICreateBillingAccountRequest) => void
}

const CREATE_FALLBACK = 'No pudimos guardar tus datos de facturación. Intenta de nuevo.'

function toRequest(value: IBillingAccountFormData): ICreateBillingAccountRequest {
  const address = value.address.trim()
  return {
    idType: value.idType,
    idNumber: normalizeIdNumber(value.idType, value.idNumber),
    legalName: value.legalName.trim(),
    email: value.email.trim(),
    ...(address ? { address } : {}),
  }
}

// What a billing form does, whatever it looks like: the client form and the panel correction
// share it.
export function useBillingAccountForm(options: IBillingAccountFormOptions) {
  const handsOver = options.mode !== 'create'
  const isEditing = options.mode === 'edit'
  const asksConsent = !handsOver && options.needsConsent
  const recordInvoiceConsent = useRecordInvoiceConsent()
  const createBillingAccount = useCreateBillingAccount()

  const idNumberSaveError = ref<string | null>(null)
  const saveError = ref<string | null>(null)

  // The answer of the server belongs to whoever sent the request: the form can only stop showing
  // it, until another one comes.
  const dismissedServerError = shallowRef<IBillingServerError | null>(null)

  const serverIdNumberError = computed(() => {
    const error = options.serverError()
    return error ? identificationMessageOf(error) : null
  })
  const idNumberError = computed(() => {
    if (idNumberSaveError.value) return idNumberSaveError.value
    return options.serverError() === dismissedServerError.value ? null : serverIdNumberError.value
  })
  const alertError = computed(() => {
    if (saveError.value) return saveError.value
    const error = options.serverError()
    return error && !serverIdNumberError.value ? error.message : null
  })
  const isSaving = computed(
    () => recordInvoiceConsent.isPending.value || createBillingAccount.isPending.value,
  )

  const form = useForm({
    defaultValues: {
      idType: options.initial?.idType ?? defaultIdTypeOfCountry(options.defaultCountryIso?.()),
      idNumber: options.initial?.idNumber ?? '',
      legalName: options.initial?.legalName ?? options.prefill.legalName,
      email: options.initial?.email ?? options.prefill.email,
      address: options.initial?.address ?? '',
      consent: false,
    } as IBillingAccountFormData,
    onSubmit: async ({ value }) => {
      if (handsOver) {
        options.onSubmit(toRequest(value))
        return
      }
      idNumberSaveError.value = null
      saveError.value = null
      try {
        if (asksConsent) await recordInvoiceConsent.mutateAsync()
        const created = await createBillingAccount.mutateAsync(toRequest(value))
        options.onSaved(created.id)
      } catch (caught) {
        const serverError = readBillingServerError(caught, CREATE_FALLBACK)
        const identificationMessage = identificationMessageOf(serverError)
        if (identificationMessage) idNumberSaveError.value = identificationMessage
        else saveError.value = serverError.message
      }
    },
  })

  const idType = form.useStore((state) => state.values.idType)

  const origin = computed(() => originOfIdType(idType.value))
  const idTypes = computed(() => idTypesOfOrigin(origin.value))

  // Once the person chose an origin or a kind, the country of the profile no longer decides.
  const hasChosen = ref(false)

  function clearIdNumberError() {
    idNumberSaveError.value = null
    dismissedServerError.value = options.serverError() ?? null
    if (!form.getFieldMeta('idNumber')) return
    form.setFieldMeta('idNumber', (meta) => ({ ...meta, errorMap: {}, errorSourceMap: {} }))
  }

  // The message under the number names the kind it was checked as: it goes with the kind.
  function selectIdType(next: BillingIdType) {
    hasChosen.value = true
    if (next === idType.value) return
    form.setFieldValue('idType', next)
    clearIdNumberError()
  }

  function selectOrigin(next: BillingIdOrigin) {
    hasChosen.value = true
    if (next === origin.value) return
    selectIdType(defaultIdTypeOfOrigin(next))
  }

  // The profile can arrive after the form is on screen. A message already under the number was
  // about the kind it started on: it goes when the kind does.
  if (!options.initial && options.defaultCountryIso) {
    watch(options.defaultCountryIso, (isoCode) => {
      if (hasChosen.value || form.getFieldMeta('idNumber')?.isDirty) return
      const next = defaultIdTypeOfCountry(isoCode)
      if (next === idType.value) return
      form.setFieldValue('idType', next, { dontUpdateMeta: true })
      clearIdNumberError()
    })
  }

  function idNumberValidator({ value }: { value: string }) {
    return isWellFormedIdNumber(idType.value, normalizeIdNumber(idType.value, value))
      ? undefined
      : ID_NUMBER_FORMAT_MESSAGES[idType.value]
  }

  const idNumberPlaceholder = computed(() => ID_NUMBER_PLACEHOLDERS[idType.value])
  const idNumberHint = computed(() => ID_NUMBER_HINTS[idType.value])
  const idNumberInputMode = computed(() =>
    origin.value === 'ecuador' ? ('numeric' as const) : ('text' as const),
  )

  return {
    form,
    idType,
    origin,
    idTypes,
    selectOrigin,
    selectIdType,
    isEditing,
    asksConsent,
    idNumberError,
    alertError,
    isSaving,
    idNumberValidator,
    idNumberPlaceholder,
    idNumberHint,
    idNumberInputMode,
  }
}
