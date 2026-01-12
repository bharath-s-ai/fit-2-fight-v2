export const daysBetween = (a: Date, b: Date) => {
  const diff =
    (b.getTime() - a.getTime()) /
    (1000 * 60 * 60 * 24)
  return Math.ceil(diff)
}