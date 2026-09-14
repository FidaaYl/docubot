type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'success';

export const logger = {
  info: (msg: string, ...args: unknown[]) => {
    console.log(`\x1b[34m[INFO]\x1b[0m \x1b[90m${new Date().toISOString()}\x1b[0m ${msg}`, ...args);
  },
  success: (msg: string, ...args: unknown[]) => {
    console.log(`\x1b[32m[SUCCESS]\x1b[0m \x1b[90m${new Date().toISOString()}\x1b[0m ${msg}`, ...args);
  },
  warn: (msg: string, ...args: unknown[]) => {
    console.warn(`\x1b[33m[WARN]\x1b[0m \x1b[90m${new Date().toISOString()}\x1b[0m ${msg}`, ...args);
  },
  error: (msg: string, ...args: unknown[]) => {
    console.error(`\x1b[31m[ERROR]\x1b[0m \x1b[90m${new Date().toISOString()}\x1b[0m ${msg}`, ...args);
  },
  debug: (msg: string, ...args: unknown[]) => {
    if (process.env.DEBUG) {
      console.log(`\x1b[35m[DEBUG]\x1b[0m \x1b[90m${new Date().toISOString()}\x1b[0m ${msg}`, ...args);
    }
  },
};
