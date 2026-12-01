/** Formats date/time in the group's timezone for notification texts. */
import dayjs from '@/common/utils/dayjs';

export function formatInGroupTimezone(
  value: Date | string,
  timezone: string,
): string {
  return dayjs.utc(value).tz(timezone).format('DD/MM [às] HH:mm');
}
