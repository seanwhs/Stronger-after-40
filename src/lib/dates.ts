// Small date helpers kept in a module of their own so server components can
// derive "today" without calling impure Date APIs during render — React's
// compiler treats cross-module calls as opaque.

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}
