export type LogLevel =
  | "INFO"
  | "SUCCESS"
  | "WARN"
  | "WARNING"
  | "ERROR"
  | "CRITICAL"
  | "DEBUG"
  | "SYSTEM";

export interface LogEntry {
  id?: number;
  timestamp: string;
  message: string;
  level: LogLevel;
  module: string;
  details?: string | null;
  correlation_id?: string;
  user_id?: string;
  snapshot?: any;
  created_at?: string;
}
