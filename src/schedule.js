export function overlaps(a, b) { return a.starts_at < b.ends_at && b.starts_at < a.ends_at; }
export function available(events, start, end) {
  let cursor = start;
  const slots = [];
  for (const item of [...events].filter(e => e.status !== 'cancelled' && overlaps(e, {starts_at:start, ends_at:end})).sort((a,b) => a.starts_at.localeCompare(b.starts_at))) {
    if (item.starts_at > cursor) slots.push({starts_at:cursor, ends_at:item.starts_at});
    if (item.ends_at > cursor) cursor = item.ends_at;
  }
  if (cursor < end) slots.push({starts_at:cursor, ends_at:end});
  return slots;
}
