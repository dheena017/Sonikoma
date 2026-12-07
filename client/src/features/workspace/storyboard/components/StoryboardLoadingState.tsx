import React from "react";
import RouteLoadingFallback from "@/shared/ui/feedback/RouteLoadingFallback";

export default function StoryboardLoadingState() {
  return (
    <div id="panels_timeline_section_loading" className="w-full flex-1 flex">
      <RouteLoadingFallback status="Loading storyboard..." />
    </div>
  );
}
