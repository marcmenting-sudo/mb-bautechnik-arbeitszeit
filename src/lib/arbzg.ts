export function autoBreakMinutes(workMinutes: number) {
  // ArbZG Mindestpause: >6 bis 9h => 30min, >9h => 45min
  if (workMinutes > 9 * 60) return 45;
  if (workMinutes > 6 * 60) return 30;
  return 0;
}

export function minutesBetween(startHHMM: string, endHHMM: string) {
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  if ([sh, sm, eh, em].some((x) => Number.isNaN(x))) return 0;
  return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
}
