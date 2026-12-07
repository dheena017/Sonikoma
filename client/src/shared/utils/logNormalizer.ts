import type { LogEntry, LogLevel } from "@/shared/types";

export function normalizeLog(log: unknown): LogEntry {
  const defaultTimestamp = new Date().toLocaleTimeString("en-US", {
    hour12: false,
  });

  if (typeof log === "object" && log !== null) {
    const record = log as Record<string, any>;
    if (record.message && record.level && record.timestamp) {
      let snapshot = record.snapshot;
      if (typeof snapshot === "string" && snapshot.startsWith("{")) {
        try {
          snapshot = JSON.parse(snapshot);
        } catch {
          snapshot = null;
        }
      }
      return {
        ...record,
        level: String(record.level || "INFO").toUpperCase() as LogLevel,
        snapshot,
      };
    }

    if (record.message) {
      let snapshot = record.snapshot;
      if (typeof snapshot === "string" && snapshot.startsWith("{")) {
        try {
          snapshot = JSON.parse(snapshot);
        } catch {
          snapshot = null;
        }
      }

      return {
        id: record.id,
        message: String(record.message),
        level: String(record.level || "INFO").toUpperCase() as LogLevel,
        module: record.module || "System",
        timestamp: record.timestamp || defaultTimestamp,
        details: record.details || "",
        correlation_id: record.correlation_id,
        user_id: record.user_id,
        snapshot,
        created_at: record.created_at,
      };
    }
  }

  const logStr = String(log);
  let level: LogLevel = "INFO";
  let module = "App";
  let message = logStr;

  const bracketMatch = logStr.match(
    /^\[([^\]]+)\]\s*(?:\[([^\]]+)\])?\s*(.*)$/
  );
  if (bracketMatch) {
    const firstTag = bracketMatch[1];
    const secondTag = bracketMatch[2];
    const rest = bracketMatch[3];
    const validLevels = [
      "INFO",
      "DEBUG",
      "WARN",
      "WARNING",
      "ERROR",
      "CRITICAL",
      "SUCCESS",
    ];

    if (secondTag && validLevels.includes(secondTag.toUpperCase())) {
      level = secondTag.toUpperCase() as LogLevel;
      module = firstTag;
      message = rest;
    } else if (validLevels.includes(firstTag.toUpperCase())) {
      level = firstTag.toUpperCase() as LogLevel;
      message = secondTag ? `[${secondTag}] ${rest}` : rest;
    } else {
      module = firstTag;
      message = secondTag ? `[${secondTag}] ${rest}` : rest;
    }
  }

  const lowerMessage = message.toLowerCase();
  if (
    lowerMessage.includes("error") ||
    lowerMessage.includes("failed") ||
    lowerMessage.includes("critical")
  ) {
    level = "ERROR";
  } else if (lowerMessage.includes("warn")) {
    level = "WARN";
  } else if (lowerMessage.includes("success")) {
    level = "SUCCESS";
  }

  return {
    timestamp: defaultTimestamp,
    message,
    level,
    module,
  };
}
