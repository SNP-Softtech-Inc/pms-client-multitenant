/* eslint-disable no-console */
// The app's only way to write to the browser console.
//
// Logs print on staging (REACT_APP_DEBUG_LOGS=true, set by deploy-staging.yml),
// in local development and in tests. A production build prints nothing, so
// clients never see debug output, record data or server errors in their console.

const NOOP = () => {};

export function isLoggingEnabled(env = process.env) {
  return env.REACT_APP_DEBUG_LOGS === "true" || env.NODE_ENV !== "production";
}

export function createLogger(env = process.env) {
  const enabled = isLoggingEnabled(env);
  const make = (level) => {
    if (!enabled) return NOOP;
    // Tests look up console at call time so jest.spyOn(console, ...) still works.
    if (env.NODE_ENV === "test") return (...args) => console[level](...args);
    // bind keeps the original file and line in the browser's console.
    return console[level].bind(console);
  };
  return { log: make("log"), warn: make("warn"), error: make("error") };
}

const logger = createLogger();

export default logger;
