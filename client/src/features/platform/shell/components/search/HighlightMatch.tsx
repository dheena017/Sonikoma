import React from "react";

interface HighlightMatchProps {
  text: string;
  query: string;
  className?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Highlights matching query tokens inside text using the Sonikoma electric-blue tint.
 */
export const HighlightMatch: React.FC<HighlightMatchProps> = ({
  text,
  query,
  className = "",
}) => {
  const tokens = Array.from(
    new Set(
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length > 0)
    )
  ).sort((a, b) => b.length - a.length);

  if (!text || tokens.length === 0) {
    return <span className={className}>{text}</span>;
  }

  const regex = new RegExp(`(${tokens.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        const isMatch = tokens.some((t) => part.toLowerCase() === t);
        if (!isMatch) return <React.Fragment key={idx}>{part}</React.Fragment>;
        return (
          <mark
            key={idx}
            className="bg-[#3B82F6]/25 text-[#93C5FD] rounded px-0.5 font-semibold"
          >
            {part}
          </mark>
        );
      })}
    </span>
  );
};

export default HighlightMatch;
