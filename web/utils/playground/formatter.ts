export function formatDaysFromSeconds(seconds: number): string {
  const days = seconds / 86400;
  return Number.isInteger(days) ? String(days) : days.toFixed(1);
}

/**
 * Format timestamp to locale string
 */
export const formatTimestamp = (timestamp?: string): string => {
  if (!timestamp) {
    return 'N/A';
  }
  try {
    return new Date(timestamp).toLocaleString();
  } catch {
    return timestamp;
  }
};

/**
 * Format response data to JSON string
 */
export const formatResponseData = (data: unknown): string => {
  return JSON.stringify(data, null, 2);
};

/** Like `formatResponseData`, without a screenshot's megabytes of base64. */
export const formatResponsePreview = (data: unknown): string =>
  JSON.stringify(
    data,
    (key, value) =>
      key === 'screenshot' && typeof value === 'string'
        ? `<base64 PNG, ${Math.round((value.length * 3) / 4 / 1024)} KB>`
        : value,
    2,
  );
