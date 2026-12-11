import React from "react";
import AudioStudioWorkspace from "@/features/audio/components/AudioStudioWorkspace";

interface AudioStudioPageProps {
  panels?: any[];
  setPanels?: (panels: any) => void;
  projectId?: string | null;
  fetchWithInterceptor?: any;
  addNotification?: (
    msg: string,
    type?: "success" | "error" | "info" | "warning"
  ) => void;
}

export default function AudioStudioPage(props: AudioStudioPageProps) {
  return <AudioStudioWorkspace {...props} embedded={false} />;
}
