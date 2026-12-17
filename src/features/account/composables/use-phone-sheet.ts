import { computed, reactive, ref, watch } from 'vue'
import { useMessage } from 'naive-ui'

import { useAddPhone } from './mutations/use-add-phone'
import { useUpdatePhone } from './mutations/use-update-phone'
import { useDeletePhone } from './mutations/use-delete-phone'
import { useSetPrimaryPhone } from './mutations/use-set-primary-phone'
import { buildUpdatePhonePayload } from '../utils/phone-payload.utils'
import type { IUserPhone } from '../types/responses/user-phone.response'

interface ISheetState {
  phoneNumber: string
  label: string
  isValid: boolean
  isWhatsapp: boolean
  makePrimary: boolean
}

const INVALID_NUMBER = 'Ese número no es un celular válido.'

export function usePhoneSheet() {
  const message = useMessage()
  const addPhone = useAddPhone()
  const updatePhone = useUpdatePhone()
  const deletePhone = useDeletePhone()
  const setPrimaryPhone = useSetPrimaryPhone()

  const isSheetOpen = ref(false)
  const isAddMode = ref(false)
  const editingPhone = ref<IUserPhone | null>(null)

  const sheetForm = reactive<ISheetState>({
    phoneNumber: '',
    label: '',
    isValid: true,
    isWhatsapp: true,
    makePrimary: false,
  })

  const numberError = ref<string | null>(null)

  const sheetTitle = computed(() => (isAddMode.value ? 'Agregar teléfono' : 'Editar teléfono'))

  const showMakePrimary = computed(
    () => !isAddMode.value && editingPhone.value !== null && !editingPhone.value.isPrimary,
  )

  const canSubmitSheet = computed(() =>
    isAddMode.value ? sheetForm.isValid && sheetForm.phoneNumber.length > 0 : true,
  )

  const isSaving = computed(
    () =>
      addPhone.isPending.value || updatePhone.isPending.value || setPrimaryPhone.isPending.value,
  )

  function openEditSheet(phone: IUserPhone) {
    isAddMode.value = false
    editingPhone.value = phone
    sheetForm.phoneNumber = phone.phoneNumber
    sheetForm.label = phone.label ?? ''
    // Only until the sheet is sent: by then the input itself is asked.
    sheetForm.isValid = true
    sheetForm.isWhatsapp = phone.isWhatsapp
    sheetForm.makePrimary = false
    numberError.value = null
    isSheetOpen.value = true
  }

  function openAddSheet() {
    isAddMode.value = true
    editingPhone.value = null
    sheetForm.phoneNumber = ''
    sheetForm.label = ''
    sheetForm.isValid = false
    sheetForm.isWhatsapp = true
    sheetForm.makePrimary = false
    numberError.value = null
    isSheetOpen.value = true
  }

  function closeSheet() {
    isSheetOpen.value = false
  }

  // Writing drops the error.
  watch(
    () => sheetForm.phoneNumber,
    () => (numberError.value = null),
  )

  async function submitAdd() {
    if (!sheetForm.isValid) numberError.value = INVALID_NUMBER
    if (!canSubmitSheet.value) return

    try {
      await addPhone.mutateAsync({
        phoneNumber: sheetForm.phoneNumber,
        label: sheetForm.label.trim() || undefined,
        isWhatsapp: sheetForm.isWhatsapp,
      })
    } catch {
      return
    }
    message.success('Teléfono agregado')
    closeSheet()
  }

  async function submitEdit() {
    const phone = editingPhone.value
    if (!phone) return

    // A saved number that was not touched is not checked again: the rest of the sheet can still
    // be saved. A changed one that is not valid stops the send, with the reason under it.
    if (!sheetForm.isValid && sheetForm.phoneNumber !== phone.phoneNumber) {
      numberError.value = INVALID_NUMBER
      return
    }
    const payload = buildUpdatePhonePayload(sheetForm, phone)
    const hasFieldChanges = Object.keys(payload).length > 0
    const shouldSetPrimary = sheetForm.makePrimary && !phone.isPrimary

    try {
      if (hasFieldChanges) {
        await updatePhone.mutateAsync({ phoneId: phone.id, payload })
      }

      if (shouldSetPrimary) {
        await setPrimaryPhone.mutateAsync(phone.id)
      }
    } catch {
      return
    }

    if (hasFieldChanges || shouldSetPrimary) {
      message.success('Teléfono actualizado')
    }

    closeSheet()
  }

  // The sheet says whether the number is valid as it is sent, asked to the input itself: the
  // input only announces validity when it changes, and an edit opens as valid.
  function submitSheet(isNumberValid?: boolean) {
    if (typeof isNumberValid === 'boolean') sheetForm.isValid = isNumberValid
    return isAddMode.value ? submitAdd() : submitEdit()
  }

  async function removePhone(phone: IUserPhone) {
    try {
      await deletePhone.mutateAsync(phone.id)
    } catch {
      return
    }
    message.success('Teléfono eliminado')
    closeSheet()
  }

  function confirmDelete() {
    if (editingPhone.value) removePhone(editingPhone.value)
  }

  return {
    isSheetOpen,
    isAddMode,
    sheetForm,
    numberError,
    sheetTitle,
    showMakePrimary,
    canSubmitSheet,
    isSaving,
    openEditSheet,
    openAddSheet,
    submitSheet,
    confirmDelete,
  }
}
