/**
 * Timezone utilities for standardizing date/time handling across the application
 */

// India Standard Time offset in minutes (UTC+5:30)
export const IST_OFFSET_MINUTES = 5 * 60 + 30;
export const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Convert a date to India Standard Time (UTC+5:30)
 * @param date The date to convert
 * @returns Date object in IST timezone
 */
export function convertToIST(date: Date): Date {
  // Create a new date to avoid mutating the original
  const localDate = new Date(date);
  
  // Add the IST offset (UTC+5:30)
  const istDate = new Date(localDate.getTime() + (IST_OFFSET_MINUTES * 60000));
  
  return istDate;
}

/**
 * Convert a date from India Standard Time to UTC
 * @param date The date in IST to convert to UTC
 * @returns Date object in UTC timezone
 */
export function convertFromIST(date: Date): Date {
  // Create a new date to avoid mutating the original
  const istDate = new Date(date);
  
  // Subtract the IST offset to get UTC
  const utcDate = new Date(istDate.getTime() - (IST_OFFSET_MINUTES * 60000));
  
  return utcDate;
}

/**
 * Format a date as YYYY-MM-DDTHH:MM to be used in datetime-local inputs
 * @param date The date to format
 * @param useIST Whether to convert to IST first (default: true)
 * @returns Formatted date string in YYYY-MM-DDTHH:MM format
 */
export function formatDateForDateTimeInput(date: Date, useIST: boolean = true): string {
  // First convert to IST if required
  const formattedDate = useIST ? convertToIST(date) : date;
  
  // Format as YYYY-MM-DDTHH:MM
  return formattedDate.toISOString().slice(0, 16);
}

/**
 * Parse a date from a datetime-local input value (which is in local time)
 * and convert it to UTC for storage
 * @param dateString The date string from datetime-local input (YYYY-MM-DDTHH:MM)
 * @param fromIST Whether the input date is in IST and should be converted to UTC (default: true)
 * @returns Date object in UTC timezone
 */
export function parseDateFromDateTimeInput(dateString: string, fromIST: boolean = true): Date {
  // Parse the date string as local time
  const localDate = new Date(dateString);
  
  // If we need to convert from IST to UTC
  if (fromIST) {
    return convertFromIST(localDate);
  }
  
  return localDate;
}

/**
 * Format a date to display in India Standard Time
 * @param date The date to format
 * @returns Formatted date string in IST
 */
export function formatISTDateTime(date: Date): string {
  const istDate = convertToIST(date);
  
  // Format using Indian locale and IST timezone
  return istDate.toLocaleString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }) + ' IST';
}