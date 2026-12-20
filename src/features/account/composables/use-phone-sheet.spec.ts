import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'

import PhoneSheet from '../presentation/components/PhoneList/PhoneSheet/PhoneSheet.vue'
import type { IUserPhone } from '../types/responses/user-phone.response'
import { usePhoneSheet } from './use-phone-sheet'

const add = vi.fn()
const update = vi.fn()
const success = vi.fn()

vi.mock('./mutations/use-add-phone', () => ({
  useAddPhone: () => ({ mutateAsync: add, isPending: ref(false) }),
}))
vi.mock('./mutations/use-update-phone', () => ({
  useUpdatePhone: () => ({ mutateAsync: update, isPending: ref(false) }),
}))
vi.mock('./mutations/use-delete-phone', () => ({
  useDeletePhone: () => ({ mutateAsync: vi.fn(), isPending: ref(false) }),
}))
vi.mock('./mutations/use-set-primary-phone', () => ({
  useSetPrimaryPhone: () => ({ mutateAsync: vi.fn(), isPending: ref(false) }),
}))
vi.mock('naive-ui', async (original) => ({
  ...(await original<typeof import('naive-ui')>()),
  useMessage: () => ({ success, warning: vi.fn() }),
}))
vi.mock('intl-tel-input/styles', () => ({}))

// NModal teleports its content; render the slots inline so the sheet is reachable.
const NModalStub = defineComponent({
  props: { show: Boolean },
  template: '<div v-if="show"><slot /><slot name="footer" /></div>',
})

// The sheet wired to its composable the way PhoneList wires it, with the real phone input.
const Host = defineComponent({
  setup(_, { expose }) {
    const sheet = usePhoneSheet()
    expose({ sheet })
    return () =>
      h(PhoneSheet, {
        show: sheet.isSheetOpen.value,
        'onUpdate:show': (value: boolean) => (sheet.isSheetOpen.value = value),
        phoneNumber: sheet.sheetForm.phoneNumber,
        'onUpdate:phoneNumber': (value: string) => (sheet.sheetForm.phoneNumber = value),
        label: sheet.sheetForm.label,
        'onUpdate:label': (value: string) => (sheet.sheetForm.label = value),
        isValid: sheet.sheetForm.isValid,
        'onUpdate:isValid': (value: boolean) => (sheet.sheetForm.isValid = value),
        isWhatsapp: sheet.sheetForm.isWhatsapp,
        'onUpdate:isWhatsapp': (value: boolean) => (sheet.sheetForm.isWhatsapp = value),
        makePrimary: sheet.sheetForm.makePrimary,
        'onUpdate:makePrimary': (value: boolean) => (sheet.sheetForm.makePrimary = value),
        title: sheet.sheetTitle.value,
        isAddMode: sheet.isAddMode.value,
        showMakePrimary: sheet.showMakePrimary.value,
        canSubmit: sheet.canSubmitSheet.value,
        isSaving: sheet.isSaving.value,
        numberError: sheet.numberError.value,
        onSave: sheet.submitSheet,
        onDelete: sheet.confirmDelete,
      })
  },
})

const mounted: VueWrapper[] = []

async function openEdit(phone: IUserPhone) {
  const wrapper = mount(Host, {
    attachTo: document.body,
    global: { stubs: { Modal: NModalStub } },
  })
  mounted.push(wrapper)
  const { sheet } = wrapper.vm as unknown as { sheet: ReturnType<typeof usePhoneSheet> }
  sheet.openEditSheet(phone)
  await flushPromises()
  return { wrapper, sheet }
}

const saveButton = (wrapper: VueWrapper) =>
  wrapper.findAll('button').find((button) => button.text() === 'Guardar')!

const errorOf = (wrapper: VueWrapper) => {
  const error = wrapper.find('[role="alert"]')
  return error.exists() ? error.text() : null
}

// An Ecuadorian mobile one digit short: saved before numbers were checked precisely.
const SAVED_INVALID: IUserPhone = {
  id: 'p1',
  phoneNumber: '+59399123456',
  label: 'Personal',
  isWhatsapp: true,
  isPrimary: true,
}

describe('usePhoneSheet with its sheet', () => {
  afterEach(() => {
    add.mockReset()
    update.mockReset()
    success.mockReset()
    while (mounted.length) mounted.pop()!.unmount()
  })

  it('does not send a saved number that was not valid when it is rewritten as another one that is not', async () => {
    const { wrapper, sheet } = await openEdit(SAVED_INVALID)

    await wrapper.get('input[type="tel"]').setValue('9912')
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(sheet.sheetForm.phoneNumber).toBe('+5939912')
    expect(update).not.toHaveBeenCalled()
    expect(errorOf(wrapper)).toBe('Ese número no es un celular válido.')
    expect(sheet.isSheetOpen.value).toBe(true)
  })

  it('sends nothing else of the sheet either while the new number is not valid', async () => {
    const { wrapper, sheet } = await openEdit(SAVED_INVALID)

    await wrapper.get('input[type="tel"]').setValue('9912')
    sheet.sheetForm.label = 'Trabajo'
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(update).not.toHaveBeenCalled()
    expect(success).not.toHaveBeenCalled()
  })

  it('drops the error once the number is written again, and sends it when it is valid', async () => {
    update.mockResolvedValue({ id: 'p1' })
    const { wrapper, sheet } = await openEdit(SAVED_INVALID)
    await wrapper.get('input[type="tel"]').setValue('9912')
    await saveButton(wrapper).trigger('click')
    await flushPromises()
    expect(errorOf(wrapper)).not.toBeNull()

    await wrapper.get('input[type="tel"]').setValue('991234567')
    expect(errorOf(wrapper)).toBeNull()
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(update).toHaveBeenCalledWith({
      phoneId: 'p1',
      payload: { phoneNumber: '+593991234567' },
    })
    expect(sheet.isSheetOpen.value).toBe(false)
  })

  it('still saves the rest of the sheet when the saved number, valid or not, was not touched', async () => {
    update.mockResolvedValue({ id: 'p1' })
    const { wrapper, sheet } = await openEdit(SAVED_INVALID)

    sheet.sheetForm.label = 'Trabajo'
    await flushPromises()
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(update).toHaveBeenCalledWith({ phoneId: 'p1', payload: { label: 'Trabajo' } })
    expect(errorOf(wrapper)).toBeNull()
  })

  it('opens the next number without the error of the last one', async () => {
    const { wrapper, sheet } = await openEdit(SAVED_INVALID)
    await wrapper.get('input[type="tel"]').setValue('9912')
    await saveButton(wrapper).trigger('click')
    await flushPromises()
    expect(errorOf(wrapper)).not.toBeNull()

    sheet.openEditSheet({ ...SAVED_INVALID, id: 'p2', phoneNumber: '+593991234567' })
    await flushPromises()

    expect(errorOf(wrapper)).toBeNull()
  })
})
