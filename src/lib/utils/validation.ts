// ---------- BASIC VALIDATIONS ----------

export function isEmpty(value: string) {
  return !value || value.trim() === ""
}

export function isMobileValid(mobile: string) {
  return /^[6-9]\d{9}$/.test(mobile)
}

export function isNameValid(name: string) {
  return name.length >= 2
}

export function isAmountValid(amount: number) {
  return amount > 0
}

export function isDateValid(date: string) {
  return !isNaN(new Date(date).getTime())
}

// ---------- MEMBER FORM VALIDATION ----------

export function validateMemberForm(data: {
  name: string
  mobile: string
  plan: string
  start_date: string
  amount: number
}) {
  if (isEmpty(data.name)) return "Name is required"
  if (!isNameValid(data.name)) return "Name too short"

  if (isEmpty(data.mobile)) return "Mobile is required"
  if (!isMobileValid(data.mobile)) return "Invalid mobile number"

  if (isEmpty(data.plan)) return "Plan is required"

  if (!isDateValid(data.start_date)) return "Invalid start date"

  if (!isAmountValid(data.amount)) return "Amount must be greater than 0"

  return null // ✅ valid
}