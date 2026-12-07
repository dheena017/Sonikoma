import { useState } from "react";
import type { CharacterBio } from "@/shared/types";

export function useCanvasEditorState() {
  const [characters, setCharacters] = useState<CharacterBio[]>([]);
  const [activePreviewTab, setActivePreviewTab] = useState<
    "video" | "timeline"
  >("timeline");
  const [editingImageIdx, setEditingImageIdx] = useState<number | null>(null);
  const [editCropTop, setEditCropTop] = useState(0);
  const [editCropBottom, setEditCropBottom] = useState(0);
  const [editCropLeft, setEditCropLeft] = useState(0);
  const [editCropRight, setEditCropRight] = useState(0);
  const [editAutoTrim, setEditAutoTrim] = useState(true);
  const [imageEditStates, setImageEditStates] = useState<Record<string, any>>(
    {}
  );
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  return {
    characters,
    setCharacters,
    activePreviewTab,
    setActivePreviewTab,
    editingImageIdx,
    setEditingImageIdx,
    editCropTop,
    setEditCropTop,
    editCropBottom,
    setEditCropBottom,
    editCropLeft,
    setEditCropLeft,
    editCropRight,
    setEditCropRight,
    editAutoTrim,
    setEditAutoTrim,
    imageEditStates,
    setImageEditStates,
    isSavingEdit,
    setIsSavingEdit,
  };
}
