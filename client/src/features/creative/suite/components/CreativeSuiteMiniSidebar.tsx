import React, { useState } from"react";
import {
  Menu,
  LayoutGrid,
  Globe,
  Youtube,
  ExternalLink,
  Bot,
  Image as ImageIcon,
  Film,
} from"lucide-react";
import TooltipPortal from"@/shared/ui/common/TooltipPortal";

interface CreativeSuiteMiniSidebarProps {
  currentPath: string;
  navigateTo: (path: string) => void;
  panels?: any[];
  onOpenSidebar?: () => void;
}

const CreativeSuiteMiniSidebarInner: React.FC<
  CreativeSuiteMiniSidebarProps
> = ({ currentPath, navigateTo, panels = [], onOpenSidebar }) => {
  const groups = [
    {
      name:"Hub",
      items: [
        {
          id:"dashboard",
          label:"Creative Hub",
          icon: LayoutGrid,
          path:"/creative-suite",
          requiresPanels: false,
        },
      ],
    },
    {
      name:"Agent",
      items: [
        {
          id:"agent",
          label:"Autonomous Webtoon Agent",
          icon: Bot,
          path:"/creative-suite/agent",
          requiresPanels: false,
        },
      ],
    },
    {
      name:"Visuals",
      items: [
        {
          id: "ai-series",
          label: "AI Series Studio",
          icon: Film,
          path: "/creative-suite/ai-series",
          requiresPanels: false,
        },
        {
          id:"thumbnails",
          label:"Thumbnail Studio",
          icon: ImageIcon,
          path:"/creative-suite/thumbnails",
          requiresPanels: false,
        },
        {
          id:"translation",
          label:"Translation",
          icon: Globe,
          path:"/creative-suite/translation",
          requiresPanels: true,
        },
      ],
    },
    {
      name:"Distribution",
      items: [
        {
          id:"youtube",
          label:"YouTube Publisher",
          icon: Youtube,
          path:"/creative-suite/youtube",
          requiresPanels: false,
        },
      ],
    },
  ];

  const isActive = (path: string) => {
    if (path ==="/creative-suite") {
      return (
        currentPath ==="/creative-suite" ||
        currentPath ==="/creative-suite/" ||
        currentPath ==="/creative-suite-dashboard"
      );
    }
    if (path === "/creative-suite/ai-series" || path === "/ai-series") {
      return (
        currentPath === "/creative-suite/ai-series" ||
        currentPath.startsWith("/creative-suite/ai-series") ||
        currentPath === "/ai-series" ||
        currentPath.startsWith("/ai-series") ||
        currentPath.startsWith("/studio/ai-series") ||
        /^\/series\/[^/]+\/(manhwa|comic|anime)\/?$/.test(currentPath)
      );
    }
    if (path ==="/creative-suite/translation") {
      return (
        currentPath ==="/creative-suite/translation" ||
        currentPath.startsWith("/creative-suite/translation") ||
        currentPath ==="/creative-suite/panel-assistant" ||
        currentPath.startsWith("/creative-suite/panel-assistant") ||
        currentPath ==="/translation" ||
        currentPath ==="/panel-assistant"
      );
    }
    return (
      currentPath === path ||
      currentPath.startsWith(path +"?") ||
      currentPath.startsWith(path +"/")
    );
  };

  const SidebarItem: React.FC<{ item: any }> = ({ item }) => {
    const [hover, setHover] = useState(false);
    const [rect, setRect] = useState<DOMRect | null>(null);
    const active = isActive(item.path);
    const isLocked = false;
    const Icon = item.icon;

    const handleEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
      setRect(e.currentTarget.getBoundingClientRect());
      setHover(true);
    };

    return (
      <div className="relative group w-full flex justify-center py-0.5">
        {/* Left edge active indicator bar */}
        <div
          className={`absolute left-0.5 top-1/2 -translate-y-1/2 w-1 rounded-r-full transition-all duration-300 z-10 ${
            active
              ?"h-5 bg-[#3B82F6] opacity-100"
              :"h-0 bg-transparent opacity-0"
          }`}
        />

        <button
          onClick={() => navigateTo(item.path)}
          onMouseEnter={handleEnter}
          onMouseLeave={() => setHover(false)}
          aria-label={item.label}
          className="p-1 transition-all duration-200 cursor-pointer relative flex items-center justify-center group-active:scale-95 outline-none"
        >
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 shadow-sm ${
              active
                ? "bg-[#3B82F6] border border-[#60A5FA]/40 text-white"
                : isLocked
                ? "bg-[#121212] border border-[#2F2F2F] opacity-40 cursor-not-allowed"
                : "bg-transparent border border-transparent text-neutral-400 group-hover:bg-[#1E1E1E] group-hover:border-neutral-700 group-hover:text-white"
            }`}
          >
            <Icon
              className={`w-4 h-4 transition-colors duration-200 ${
                active
                  ? "text-white"
                  : isLocked
                  ? "text-neutral-700"
                  : "text-neutral-400 group-hover:text-[#3B82F6]"
              }`}
            />
          </div>
        </button>
        <TooltipPortal
          text={`${item.label}${isLocked ? " 🔒 (Locked)" : ""}`}
          visible={hover}
          anchorRect={rect}
        />
      </div>
    );
  };

  const [returnHover, setReturnHover] = useState(false);
  const [returnRect, setReturnRect] = useState<DOMRect | null>(null);
  const [menuHover, setMenuHover] = useState(false);
  const [menuRect, setMenuRect] = useState<DOMRect | null>(null);

  return (
    <aside className="fixed top-0 bottom-0 left-0 w-14 h-screen bg-neutral-950/85 backdrop-blur-2xl border-r border-white/10 hidden lg:flex flex-col items-center z-40 shadow-[8px_0_32px_rgba(0,0,0,0.6)] select-none overflow-hidden">
      {/* Top Header / Menu Toggle Button Area (Matches Header h-16) */}
      <div className="h-16 w-full flex items-center justify-center border-b border-white/10 shrink-0">
        <button
          onClick={onOpenSidebar}
          onMouseEnter={(e) => {
            setMenuRect(e.currentTarget.getBoundingClientRect());
            setMenuHover(true);
          }}
          onMouseLeave={() => setMenuHover(false)}
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#202127] hover:bg-[#282a32] border border-[#33353e] hover:border-[#4b4e5c] text-white transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
          aria-label="Toggle Navigation Menu"
          title="Toggle Creative Menu"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>
        <TooltipPortal
          text="Toggle Navigation Menu"
          visible={menuHover}
          anchorRect={menuRect}
        />
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 w-full overflow-y-auto overflow-x-hidden flex flex-col items-center space-y-1.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pt-2">
        {groups.map((group, groupIdx) => (
          <div
            key={group.name}
            className="w-full flex flex-col items-center pb-1"
          >
            {/* Section divider + label */}
            <div
              className="w-full flex flex-col items-center"
              style={{
                marginTop: groupIdx > 0 ? "0.6rem" : "0.2rem",
                marginBottom: "0.4rem",
              }}
            >
              {groupIdx > 0 && (
                <div className="w-6 h-[1px] bg-neutral-800/80 rounded-full mb-1.5" />
              )}
              <span className="text-[8px] font-sans font-bold uppercase tracking-[0.14em] text-neutral-400 select-none text-center w-full px-0.5 truncate">
                {group.name}
              </span>
            </div>

            {group.items.map((item) => (
              <SidebarItem key={item.id} item={item} />
            ))}
          </div>
        ))}
      </div>

      {/* Return to App Dashboard */}
      <div className="mt-auto pt-3 flex justify-center w-full pb-2 border-t border-white/10 shrink-0">
        <div className="relative group w-full flex justify-center">
          <button
            onClick={() => navigateTo("/dashboard")}
            onMouseEnter={(e) => {
              setReturnRect(e.currentTarget.getBoundingClientRect());
              setReturnHover(true);
            }}
            onMouseLeave={() => setReturnHover(false)}
            aria-label="Main Dashboard"
            className="w-9 h-9 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white transition-all shadow-lg active:scale-90 border border-[#60A5FA]/40 cursor-pointer flex items-center justify-center"
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-white" />
          </button>
          <TooltipPortal
            text="Main Dashboard"
            visible={returnHover}
            anchorRect={returnRect}
          />
        </div>
      </div>
    </aside>
  );
};

const CreativeSuiteMiniSidebar = React.memo(CreativeSuiteMiniSidebarInner);
export default CreativeSuiteMiniSidebar;
