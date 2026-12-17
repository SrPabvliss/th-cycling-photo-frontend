export const DEFAULT_COUNTRY_ISO = 'EC'

export const PHONE_PRIORITY_ISOS = ['ec', 'co', 'pe', 'cl', 'ar', 'mx']

/**
 * The lines a person can be written to on WhatsApp. 'MOBILE' also lets through the countries
 * where mobile and fixed lines share their ranges (Chile, Mexico, the United States); a line
 * known to be fixed does not pass. The api refuses the same numbers.
 */
export const PHONE_NUMBER_TYPES: 'MOBILE'[] = ['MOBILE']

export const PHONE_INPUT_OPTIONS = {
  initialCountry: DEFAULT_COUNTRY_ISO.toLowerCase(),
  separateDialCode: true,
  strictMode: true,
  countryOrder: PHONE_PRIORITY_ISOS,
  i18n: { searchPlaceholder: 'Buscar país...' },
}

// The fields whose number the api takes as a mobile only: registration, the buyer's phones
// (both lists) and the contact phone of an order. They have no fixed placeholder: the input
// shows the mobile example of the selected country, and changes it with the code. The phones of
// an organizer's business take any kind of line and keep their own placeholder.
export const MOBILE_PHONE_INPUT_OPTIONS = {
  ...PHONE_INPUT_OPTIONS,
  allowedNumberTypes: PHONE_NUMBER_TYPES,
}
