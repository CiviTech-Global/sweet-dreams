import 'server-only';
/** One JSON object per line, ready for any log collector. Never pass customer details in here. */
const write = (level: 'info' | 'warn' | 'error', event: string, data: Record<string, unknown> = {}) =>
  console[level](JSON.stringify({ at: new Date().toISOString(), level, event, ...data }));
export const log = {
  info: (event: string, data?: Record<string, unknown>) => write('info', event, data),
  warn: (event: string, data?: Record<string, unknown>) => write('warn', event, data),
  error: (event: string, error: unknown, data?: Record<string, unknown>) =>
    write('error', event, {
      ...data,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack?.split('\n').slice(0, 4).join(' | ') : undefined,
    }),
};
