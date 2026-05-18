import { isAxiosError } from 'axios';

/**
 * Reads API error message from axios responses (Express error middleware shape).
 */
const unreachable =
  'Cannot reach the API. Ensure MongoDB is running, then start the server. From the project root run `npm install` once, then `npm run dev` (starts server + client). Or run `cd server && npm run dev` in a separate terminal.';

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    if (!err.response && (err.code === 'ERR_NETWORK' || err.message === 'Network Error')) {
      return unreachable;
    }
    const status = err.response?.status;
    if (status === 502 || status === 504) {
      return unreachable;
    }
    const msg = err.response?.data as { message?: string } | undefined;
    if (msg?.message && typeof msg.message === 'string') return msg.message;
  }
  return fallback;
}
