// Export Single Canonical AI Smart Routing Drawer & Selector from AI Core
export {
  default as AISmartRoutingDrawer,
  AISmartRoutingDrawer as AIModelSelector,
  AISmartRoutingDrawer as NamedAIModelSelector,
} from "./components/AISmartRoutingDrawer";
export type {
  AISmartRoutingDrawerProps,
  AISmartRoutingDrawerProps as AIModelSelectorProps,
} from "./components/AISmartRoutingDrawer";

// Export HeaderCreditsPopover
export { default as HeaderCreditsPopover } from "./components/HeaderCreditsPopover";
export type { HeaderCreditsPopoverProps } from "./components/HeaderCreditsPopover";

// Export Hooks & Stores
export * from "./hooks/useAIModels";
export * from "./hooks/useAutoAnalysis";
export * from "./hooks/useAIModelStore";

// Export Components
export * from "./components";

// ── Standardized Clean AI Core Pages ───────────────────────────────────────
export { default as AIRoutingPage } from "./pages/AIRoutingPage";
export { default as AIModelsRoutingPage } from "./pages/AIRoutingPage";
