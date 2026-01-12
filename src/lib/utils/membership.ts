export type PlanType = "monthly" | "quarterly" | "half-yearly" | "yearly"

const PLAN_DAYS: Record<PlanType, number> = {
  monthly: 30,
  quarterly: 90,
  "half-yearly": 180,
  yearly: 365,
}

// 🔹 calculate end date from start + plan
export function calculateEndDate(startDate: string, plan: PlanType): string {
  const date = new Date(startDate)
  date.setDate(date.getDate() + PLAN_DAYS[plan])
  return date.toISOString().split("T")[0]
}

// 🔹 calculate remaining days
export function getRemainingDays(endDate: string): number {
  const today = new Date()
  const end = new Date(endDate)
  const diff = end.getTime() - today.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

// 🔹 membership status
export function getMembershipStatus(endDate: string): "active" | "expired" {
  return getRemainingDays(endDate) >= 0 ? "active" : "expired"
}

// 🔹 format date nicely
export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN")
}

// 🔹 auto generate member ID (1 → 1400+)
export function generateMemberCode(lastNumber: number) {
  return `M${String(lastNumber + 1).padStart(4, "0")}`
}