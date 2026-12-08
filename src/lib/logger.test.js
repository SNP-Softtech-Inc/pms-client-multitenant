import logger, { createLogger, isLoggingEnabled } from "./logger";

describe("logger", () => {
  afterEach(() => jest.restoreAllMocks());

  it("prints nothing in a production build without the staging switch", () => {
    const spies = ["log", "warn", "error"].map((l) => jest.spyOn(console, l).mockImplementation(() => {}));
    const prod = createLogger({ NODE_ENV: "production" });
    prod.log("a");
    prod.warn("b");
    prod.error("c");
    spies.forEach((s) => expect(s).not.toHaveBeenCalled());
    expect(isLoggingEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(isLoggingEnabled({ NODE_ENV: "production", REACT_APP_DEBUG_LOGS: "false" })).toBe(false);
  });

  it("prints on staging, where the build sets REACT_APP_DEBUG_LOGS=true", () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    const staging = createLogger({ NODE_ENV: "production", REACT_APP_DEBUG_LOGS: "true" });
    staging.log("hello", 1);
    staging.error("boom");
    expect(log).toHaveBeenCalledWith("hello", 1);
    expect(error).toHaveBeenCalledWith("boom");
  });

  it("prints in local development", () => {
    expect(isLoggingEnabled({ NODE_ENV: "development" })).toBe(true);
  });

  it("the default logger reaches console in tests, so console spies keep working", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    logger.warn("careful", { a: 1 });
    expect(warn).toHaveBeenCalledWith("careful", { a: 1 });
  });
});
