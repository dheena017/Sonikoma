import React from "react";
import { Globe, Shield, Sparkles, Swords } from "lucide-react";
import InspectorEmptyState from "./InspectorEmptyState";

export interface WorldBibleTabProps {
  logline?: string;
  worldBible?: Record<string, unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const formatLabel = (key: string): string =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined) return "Not specified";
  if (typeof value === "string") return value.trim() || "Not specified";
  return String(value);
};

const getSectionIcon = (key: string) => {
  const normalizedKey = key.toLowerCase();
  const className = "h-3.5 w-3.5";

  if (normalizedKey.includes("magic")) return <Sparkles className={className} />;
  if (normalizedKey.includes("faction")) return <Shield className={className} />;
  if (normalizedKey.includes("conflict")) return <Swords className={className} />;
  return <Globe className={className} />;
};

const renderWorldValue = (value: unknown): React.ReactNode => {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-xs italic text-neutral-500">None specified</span>;
    }

    return (
      <ul className="space-y-1.5">
        {value.map((item, index) => (
          <li key={index} className="flex items-start gap-2 text-xs leading-relaxed text-text-secondary">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-blue/70" />
            <span>{isRecord(item) || Array.isArray(item) ? renderWorldValue(item) : formatValue(item)}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (isRecord(value)) {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return <span className="text-xs italic text-neutral-500">No details provided</span>;
    }

    return (
      <dl className="divide-y divide-border-subtle">
        {entries.map(([key, detail]) => {
          const isStructured = isRecord(detail) || Array.isArray(detail);
          const normalizedKey = key.toLowerCase();

          return (
            <div key={key} className="py-2 first:pt-0 last:pb-0">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                {formatLabel(key)}
              </dt>
              <dd className="mt-1">
                {isStructured ? (
                  <div className="rounded-lg border border-border-subtle bg-canvas-subtle p-2.5">
                    {renderWorldValue(detail)}
                  </div>
                ) : normalizedKey === "type" ? (
                  <span className="inline-flex rounded-md border border-accent-blue/30 bg-accent-blue/10 px-2 py-1 text-xs font-medium text-accent-blue">
                    {formatValue(detail)}
                  </span>
                ) : (
                  <span
                    className={
                      normalizedKey === "name"
                        ? "text-sm font-semibold text-text-primary"
                        : "text-xs leading-relaxed text-text-secondary"
                    }
                  >
                    {formatValue(detail)}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    );
  }

  return <>{formatValue(value)}</>;
};

const WorldBibleTab: React.FC<WorldBibleTabProps> = ({ logline, worldBible }) => {
  const hasLogline = Boolean(logline?.trim());
  const hasWorldBible = Boolean(worldBible && Object.keys(worldBible).length > 0);

  return (
    <div className="space-y-4 animate-in fade-in">
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-panel shadow-md">
        <header className="flex items-center gap-2 border-b border-border-subtle bg-white/[0.02] px-4 py-3">
          <Globe className="h-3.5 w-3.5 text-accent-blue" />
          <div>
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-text-primary">
              World Bible & Setting Lore
            </h2>
            <p className="mt-0.5 text-[11px] text-text-secondary">
              Continuity rules, magic systems, and environmental atmosphere
            </p>
          </div>
        </header>
        <div className="space-y-3 p-3">
          {hasLogline ? (
            <div className="space-y-2 rounded-xl border border-border-subtle bg-canvas-subtle p-3">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-accent-blue">
                Core Logline
              </span>
              <p className="text-xs leading-relaxed text-neutral-200">{logline}</p>
            </div>
          ) : hasWorldBible ? (
            <InspectorEmptyState
              title="No logline registered"
              description="Add a series logline to provide context for the world rules."
            />
          ) : null}

          {hasWorldBible ? (
            <div className="space-y-3 rounded-xl border border-border-subtle bg-canvas-subtle p-3">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-accent-blue">
                Continuity & Lore Rules
              </span>
              <div className="space-y-3">
                {Object.entries(worldBible ?? {}).map(([key, value]) => {
                  const isStructured = isRecord(value) || Array.isArray(value);

                  return (
                    <section
                      key={key}
                      className="space-y-2 rounded-xl border border-border-subtle bg-surface-panel p-3"
                    >
                      <h3 className="flex items-center gap-2 text-xs font-semibold text-text-primary">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent-blue/10 text-accent-blue">
                          {getSectionIcon(key)}
                        </span>
                        {formatLabel(key)}
                      </h3>
                      {isStructured ? (
                        renderWorldValue(value)
                      ) : (
                        <p className="border-l-2 border-accent-blue/40 pl-3 text-xs leading-relaxed text-text-secondary">
                          {formatValue(value)}
                        </p>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>
          ) : hasLogline ? (
            <InspectorEmptyState
              title="No continuity rules yet"
              description="World lore and continuity rules will appear here when available."
            />
          ) : null}

          {!hasLogline && !hasWorldBible && (
            <InspectorEmptyState
              title="World Bible is empty"
              description="The series logline and continuity rules will appear here when available."
            />
          )}
        </div>
      </section>
    </div>
  );
};

export default WorldBibleTab;
