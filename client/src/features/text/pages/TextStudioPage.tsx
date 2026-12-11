import React from "react";
import TextStudioWorkspace from "@/features/text/components/TextStudioWorkspace";

interface TextStudioPageProps {
  panels?: any[];
  setPanels?: (panels: any) => void;
  projectId?: string | null;
  seriesTitle?: string | null;
  fetchWithInterceptor?: any;
  addNotification?: (
    msg: string,
    type?: "success" | "error" | "info" | "warning"
  ) => void;
}

export default function TextStudioPage(props: TextStudioPageProps) {
  return <TextStudioWorkspace {...props} embedded={false} />;
}
