import { useState } from "react";
import * as api from "@/shared/api";
import { useBackendHealth } from "@/shared/api/hooks/useBackendHealth";

export function useBackendStartup() {
  const {
    status: backendStatus,
    latency: backendLatency,
    checkHealth: recheckBackend,
  } = useBackendHealth();
  const [isStartingBackend, setIsStartingBackend] = useState(false);
  const [startBackendError, setStartBackendError] = useState<string | null>(
    null
  );

  const startBackend = async () => {
    setIsStartingBackend(true);
    setStartBackendError(null);
    try {
      await api.startBackend();

      let attempts = 0;
      const interval = setInterval(async () => {
        attempts++;
        try {
          const data = await api.checkHealth();
          if (data) {
            clearInterval(interval);
            setIsStartingBackend(false);
            recheckBackend();
          } else if (attempts >= 30) {
            clearInterval(interval);
            setIsStartingBackend(false);
            setStartBackendError(
              "Backend started but didn't respond to health check in time."
            );
          }
        } catch {
          if (attempts >= 30) {
            clearInterval(interval);
            setIsStartingBackend(false);
            setStartBackendError(
              "Backend started but didn't respond to health check in time."
            );
          }
        }
      }, 500);
    } catch (error: any) {
      setIsStartingBackend(false);
      setStartBackendError(error.message || "Error starting backend server");
    }
  };

  return {
    backendStatus,
    backendLatency,
    recheckBackend,
    isStartingBackend,
    setIsStartingBackend,
    startBackendError,
    setStartBackendError,
    startBackend,
  };
}
