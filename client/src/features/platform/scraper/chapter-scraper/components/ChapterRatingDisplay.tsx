import React from "react";
import { Star, ThumbsUp, Eye } from "lucide-react";

interface ChapterRatingDisplayProps {
  rating?: number;
  likes?: string;
  views?: number;
  compact?: boolean;
}

export const ChapterRatingDisplay: React.FC<ChapterRatingDisplayProps> = ({
  rating,
  likes,
  views,
  compact = false,
}) => {
  const cleanLikes = likes
    ? String(likes).replace(/^like[s:\s]*/i, "").trim()
    : "";

  if (!rating && !cleanLikes && !views) {
    return null;
  }

  const renderStars = (score: number) => {
    const s = Number(score);
    if (!Number.isFinite(s)) {
      return null;
    }

    const clamped = Math.min(5, Math.max(0, s));

    const fullStars = Math.floor(clamped);
    const hasHalf = clamped % 1 !== 0;
    const halfStarsCount = hasHalf ? 1 : 0;
    const emptyStars = 5 - fullStars - halfStarsCount;

    const safeFullStars = Math.max(0, Math.min(5, fullStars));
    const safeEmptyStars = Math.max(0, Math.min(5, emptyStars));

    return (
      <div className="flex items-center gap-1">
        {Array(safeFullStars)
          .fill(0)
          .map((_, i) => (
            <Star
              key={`full-${i}`}
              size={compact ? 14 : 16}
              className="fill-yellow-400 text-yellow-400"
            />
          ))}

        {hasHalf && (
          <div className="relative w-4 h-4">
            <Star size={compact ? 14 : 16} className="text-gray-400 absolute" />
            <div className="overflow-hidden w-1/2">
              <Star
                size={compact ? 14 : 16}
                className="fill-yellow-400 text-yellow-400"
              />
            </div>
          </div>
        )}

        {Array(safeEmptyStars)
          .fill(0)
          .map((_, i) => (
            <Star
              key={`empty-${i}`}
              size={compact ? 14 : 16}
              className="text-gray-400"
            />
          ))}
      </div>
    );
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-[10px] font-mono text-neutral-400">
        {rating !== undefined && rating !== null && Number.isFinite(rating) && (
          <div className="flex items-center gap-1 text-amber-400">
            {renderStars(rating)}
            <span>{rating.toFixed(1)}</span>
          </div>
        )}
        {cleanLikes && (
          <div className="flex items-center gap-1 text-[#60A5FA]">
            <ThumbsUp size={11} className="shrink-0" />
            <span>{cleanLikes}</span>
          </div>
        )}
        {views && (
          <div className="flex items-center gap-1 text-emerald-400">
            <Eye size={11} className="shrink-0" />
            <span>{views.toLocaleString()}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2 text-sm text-gray-300">
      {rating !== undefined && rating !== null && Number.isFinite(rating) && (
        <div className="flex items-center gap-2">
          <span className="text-gray-400 min-w-[60px]">Rating:</span>
          <div className="flex items-center gap-2">
            {renderStars(rating)}
            <span className="font-medium">{rating.toFixed(1)}/5</span>
          </div>
        </div>
      )}
      {cleanLikes && (
        <div className="flex items-center gap-2">
          <ThumbsUp size={16} className="text-blue-400" />
          <span className="text-gray-400">Likes:</span>
          <span className="font-medium">{cleanLikes}</span>
        </div>
      )}
      {views && (
        <div className="flex items-center gap-2">
          <Eye size={16} className="text-green-400" />
          <span className="text-gray-400">Views:</span>
          <span className="font-medium">{views.toLocaleString()}</span>
        </div>
      )}
    </div>
  );
};

export const EpisodeRatingDisplay = ChapterRatingDisplay;
