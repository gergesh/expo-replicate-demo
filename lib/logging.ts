import { configure, type LogRecord } from "@logtape/logtape";

/**
 * Simple console sink for React Native that doesn't use %c CSS formatting
 */
function reactNativeConsoleSink(record: LogRecord): void {
  const timestamp = new Date(record.timestamp).toLocaleTimeString();
  const category = record.category.join("·");
  const level = record.level.toUpperCase().padEnd(5);
  const message =
    typeof record.message === "string"
      ? record.message
      : record.message.map((m) => (typeof m === "string" ? m : JSON.stringify(m))).join(" ");

  // Include properties if present
  const props = record.properties && Object.keys(record.properties).length > 0
    ? " " + JSON.stringify(record.properties)
    : "";

  const formatted = `[${timestamp}] ${level} [${category}] ${message}${props}`;

  switch (record.level) {
    case "debug":
      console.debug(formatted);
      break;
    case "info":
      console.info(formatted);
      break;
    case "warning":
      console.warn(formatted);
      break;
    case "error":
    case "fatal":
      console.error(formatted);
      break;
    default:
      console.log(formatted);
  }
}

export async function setupLogging() {
  await configure({
    sinks: { console: reactNativeConsoleSink },
    loggers: [
      {
        category: ["replicate"],
        lowestLevel: "debug",
        sinks: ["console"],
      },
    ],
  });
}
