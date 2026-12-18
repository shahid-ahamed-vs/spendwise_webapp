/**
 * Build consistent UTC day-boundary Date ranges from named presets or custom dates.
 * Client passes `tzOffsetMinutes` (optional, e.g. -330 for IST) or YYYY-MM-DD strings.
 */
export function resolveDateRange({ period = 'this_month', startDate, endDate, tzOffsetMinutes = 0 }) {
  const offsetMs = (Number(tzOffsetMinutes) || 0) * 60 * 1000;
  const nowUtc = Date.now();
  // Local representation shifted into UTC fields for clean calendar math
  const localNow = new Date(nowUtc - offsetMs);

  const startOfLocalDay = (y, m, d) => new Date(Date.UTC(y, m, d, 0, 0, 0, 0) + offsetMs);
  const endOfLocalDay = (y, m, d) => new Date(Date.UTC(y, m, d, 23, 59, 59, 999) + offsetMs);

  const y = localNow.getUTCFullYear();
  const m = localNow.getUTCMonth();
  const d = localNow.getUTCDate();

  switch (period) {
    case 'today':
      return { start: startOfLocalDay(y, m, d), end: endOfLocalDay(y, m, d) };

    case 'this_week': {
      // Week starts Monday
      const dayOfWeek = localNow.getUTCDay();
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const weekStart = new Date(Date.UTC(y, m, d - diffToMonday));
      const weekEnd = new Date(Date.UTC(y, m, d - diffToMonday + 6));
      return {
        start: startOfLocalDay(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate()),
        end: endOfLocalDay(weekEnd.getUTCFullYear(), weekEnd.getUTCMonth(), weekEnd.getUTCDate()),
      };
    }

    case 'last_month': {
      const firstOfLastMonth = new Date(Date.UTC(y, m - 1, 1));
      const lastOfLastMonth = new Date(Date.UTC(y, m, 0));
      return {
        start: startOfLocalDay(
          firstOfLastMonth.getUTCFullYear(),
          firstOfLastMonth.getUTCMonth(),
          firstOfLastMonth.getUTCDate()
        ),
        end: endOfLocalDay(
          lastOfLastMonth.getUTCFullYear(),
          lastOfLastMonth.getUTCMonth(),
          lastOfLastMonth.getUTCDate()
        ),
      };
    }

    case 'this_year':
      return {
        start: startOfLocalDay(y, 0, 1),
        end: endOfLocalDay(y, 11, 31),
      };

    case 'all':
      return {
        start: new Date('2000-01-01T00:00:00.000Z'),
        end: endOfLocalDay(y + 10, 11, 31),
      };

    case 'custom': {
      if (startDate && endDate) {
        const s = new Date(startDate);
        const e = new Date(endDate);
        if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())) {
          return {
            start: startOfLocalDay(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()),
            end: endOfLocalDay(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate()),
          };
        }
      }
      // Fallback to this_month
      const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      return { start: startOfLocalDay(y, m, 1), end: endOfLocalDay(y, m, lastDay) };
    }

    case 'this_month':
    default: {
      const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      return { start: startOfLocalDay(y, m, 1), end: endOfLocalDay(y, m, lastDay) };
    }
  }
}

export function getMonthWindow(year, month, tzOffsetMinutes = 0) {
  const offsetMs = (Number(tzOffsetMinutes) || 0) * 60 * 1000;
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0) + offsetMs);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = new Date(Date.UTC(year, month - 1, lastDay, 23, 59, 59, 999) + offsetMs);
  return { start, end };
}

