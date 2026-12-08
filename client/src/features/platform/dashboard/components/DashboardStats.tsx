import React from "react";
import { Layers, CheckCircle2, Zap, Clock } from "lucide-react";
import { DashboardStatsSkeleton } from "@/shared/ui/loading";
import type { DashboardStatsMetrics } from "../types";

export interface DashboardStatsProps {
  stats: DashboardStatsMetrics;
  aiSeriesCount?: number;
  loading?: boolean;
}

export default function DashboardStats({
  stats,
  aiSeriesCount = 0,
  loading = false,
}: DashboardStatsProps) {
  if (loading) {
    return (
      <div className="mb-8">
        <DashboardStatsSkeleton count={4} />
      </div>
    );
  }

  const {
    projectsCount,
    completedCount,
    totalPanels,
    estimatedRuntimeMinutes,
    healthPercentage,
  } = stats;

  const metricCards = [
    {
      id: "series",
      label: `Total Series (${aiSeriesCount} AI · ${completedCount} Done)`,
      value: projectsCount,
      icon: Layers,
      color: "text-[#60A5FA]",
      bg: "bg-[#3B82F6]/15 border-[#3B82F6]/30",
    },
    {
      id: "panels",
      label: "Panels Sliced",
      value: totalPanels.toLocaleString(),
      icon: Zap,
      color: "text-[#60A5FA]",
      bg: "bg-[#3B82F6]/15 border-[#3B82F6]/30",
    },
    {
      id: "runtime",
      label: "Reel Duration",
      value: `~${estimatedRuntimeMinutes}m`,
      icon: Clock,
      color: "text-[#60A5FA]",
      bg: "bg-[#3B82F6]/15 border-[#3B82F6]/30",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1-3. Standard Metric Summary Cards */}
      {metricCards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="p-3.5 sm:p-5 rounded-2xl bg-[#161616] border border-[#2F2F2F] shadow-md flex items-center gap-3 sm:gap-4 hover:border-[#3B82F6]/45 hover:bg-[#1C1C1C] hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 group"
          >
            <div
              className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center shrink-0 ${card.bg} ${card.color}`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-3xl font-black text-[#E5E5E5] font-mono leading-none tracking-tight">
                {card.value}
              </div>
              <div className="text-[10px] sm:text-xs text-[#9CA3AF] font-mono tracking-wide mt-1 sm:mt-1.5 truncate">
                {card.label}
              </div>
            </div>
          </div>
        );
      })}

      {/* 4. Production Health Progress Card */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-[#161616] border border-[#2F2F2F] shadow-md flex items-center gap-3 sm:gap-4 hover:border-[#3B82F6]/45 hover:bg-[#1C1C1C] hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 group">
        <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono text-[#9CA3AF] mb-1.5">
            <span>Studio Health</span>
            <span className="font-bold text-[#93C5FD] font-mono">
              {healthPercentage}%
            </span>
          </div>
          <div className="w-full bg-[#0A0A0A] rounded-full h-2 overflow-hidden border border-[#262626]">
            <div
              className="bg-[#3B82F6] h-full rounded-full transition-all duration-700"
              style={{ width: `${healthPercentage}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
