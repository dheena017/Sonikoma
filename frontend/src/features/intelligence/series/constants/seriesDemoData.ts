import type {
  AISeriesPanel,
  AISeriesProject,
  ChapterSession,
  InteractiveSpeechBubble,
} from "../api/aiSeries";

const makePreviewImage = (
  sky: string,
  horizon: string,
  glow: string,
  label: string
): string => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 960">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${sky}"/>
          <stop offset="1" stop-color="${horizon}"/>
        </linearGradient>
        <radialGradient id="glow">
          <stop stop-color="${glow}" stop-opacity=".9"/>
          <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="640" height="960" fill="url(#sky)"/>
      <circle cx="430" cy="280" r="220" fill="url(#glow)"/>
      <circle cx="430" cy="280" r="72" fill="${glow}" opacity=".82"/>
      <path d="M0 590 100 450l70 98 90-190 100 200 95-122 185 190v334H0z" fill="#101321" opacity=".8"/>
      <path d="M0 700 130 570l120 100 110-170 130 160 80-78 70 84v294H0z" fill="#080b14" opacity=".88"/>
      <path d="M285 960V640l42-46 43 46v320z" fill="#151a29"/>
      <path d="M300 705h54v14h-54zm0 48h54v14h-54zm0 48h54v14h-54z" fill="${glow}" opacity=".85"/>
      <path d="M0 840c140-50 285-20 410-50 105-25 164-76 230-70v240H0z" fill="#070910" opacity=".8"/>
      <text x="32" y="900" fill="#ffffff" fill-opacity=".72" font-family="sans-serif" font-size="24" letter-spacing="5">${label}</text>
    </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const makeBubble = (
  id: string,
  speaker: string,
  text: string,
  posY: number
): InteractiveSpeechBubble => ({
  id,
  bubble_id: id,
  speaker_name: speaker,
  text,
  bubble_type: "speech",
  pos_x: 0.5,
  pos_y: posY,
  width: 220,
  height: 74,
  font_family: "font-comic",
  font_size: 14,
  bg_color: "#FFFFFF",
  text_color: "#111827",
  border_color: "#1E293B",
  border_width: 2,
});

const makePanel = (
  index: number,
  cameraAngle: string,
  prompt: string,
  palette: [string, string, string],
  dialogue?: { speaker: string; text: string }
): AISeriesPanel => ({
  id: `demo-panel-${index}`,
  panel_id: `demo-panel-${index}`,
  panel_index: index - 1,
  order_index: index - 1,
  image_url: makePreviewImage(...palette, `SHOT ${String(index).padStart(2, "0")}`),
  image_model: "demo-preview",
  prompt,
  camera_angle: cameraAngle,
  motion_prompt: "Slow cinematic push-in with drifting rain and soft light rays",
  duration: 3.5,
  speech_text: dialogue?.text,
  speech_bubbles: dialogue
    ? [makeBubble(`demo-bubble-${index}`, dialogue.speaker, dialogue.text, 0.76)]
    : [],
});

const makeChapter = (
  chapterNumber: number,
  title: string,
  synopsis: string,
  panels: AISeriesPanel[]
): ChapterSession => ({
  id: `demo-chapter-${chapterNumber}`,
  chapter_id: `demo-chapter-${chapterNumber}`,
  session_number: 1,
  chapter_number: chapterNumber,
  title,
  summary: synopsis,
  pacing_role: "rising_action",
  status: "draft",
  progress_percent: 36,
  panels,
});

const dawnPalette: [string, string, string] = ["#263859", "#d17763", "#ffd58a"];
const tidePalette: [string, string, string] = ["#102d44", "#257a86", "#85f2df"];
const duskPalette: [string, string, string] = ["#382748", "#b15e79", "#ffc1a8"];

const firstChapter = makeChapter(
  1,
  "The Bell Beneath the Harbor",
  "Mira discovers a second clock hidden beneath the flooded city and hears it ring before the tide turns.",
  [
    makePanel(
      1,
      "wide establishing",
      "A quiet harbor city at dawn, rooftops emerging from the tide, a lone courier on a bell tower, cinematic manhwa composition.",
      dawnPalette,
      { speaker: "Mira", text: "The tide is moving the wrong way." }
    ),
    makePanel(
      2,
      "medium shot",
      "Mira lights a brass compass as pale blue runes ripple across the rain-soaked stone steps.",
      tidePalette,
      { speaker: "Mira", text: "This mark wasn't here yesterday." }
    ),
    makePanel(
      3,
      "low angle",
      "An immense clockwork bell appears beneath translucent harbor water, its gears turning around a trapped beam of moonlight.",
      duskPalette,
      { speaker: "Orin", text: "Don't let it finish the hour." }
    ),
    makePanel(
      4,
      "close-up",
      "Mira and Orin face each other on a narrow bridge, the glowing bell reflected in their eyes, dramatic close-up.",
      dawnPalette
    ),
  ]
);

const secondChapter = makeChapter(
  2,
  "A Map of Missing Hours",
  "The pair follow a living map through the old quarter, where every street remembers a different version of the city.",
  [
    makePanel(
      5,
      "overhead",
      "A parchment map unfolds above a lantern-lit table, its ink streets shifting into a spiral around a tiny blue star.",
      tidePalette,
      { speaker: "Orin", text: "It only shows places that no longer exist." }
    ),
    makePanel(
      6,
      "tracking shot",
      "Mira runs across a rain-slick bridge while paper lanterns rise from the water and illuminate a hidden doorway.",
      duskPalette
    ),
    makePanel(
      7,
      "dramatic wide",
      "A hidden archive opens beneath the bridge, shelves of brass clocks glowing in the dark as the characters enter.",
      dawnPalette,
      { speaker: "Mira", text: "Then let's find out who erased them." }
    ),
  ]
);

const thirdChapter = makeChapter(
  3,
  "The Keeper's Promise",
  "A retired timekeeper reveals the cost of turning back the city's final clock.",
  [
    makePanel(
      8,
      "interior wide",
      "A retired timekeeper sits among suspended clocks, warm lamplight cutting through a deep teal archive.",
      tidePalette
    ),
    makePanel(
      9,
      "close-up",
      "A weathered hand offers Mira a tiny silver key; a red reflection warns of the danger ahead.",
      duskPalette,
      { speaker: "Keeper", text: "Every hour you restore takes one from someone else." }
    ),
  ]
);

const demoChapters = [firstChapter, secondChapter, thirdChapter];
const secondSeasonChapters = demoChapters.map((chapter, index) => ({
  ...chapter,
  id: `demo-s2-chapter-${index + 1}`,
  chapter_id: `demo-s2-chapter-${index + 1}`,
  session_number: 2,
  chapter_number: index + 1,
  title: ["The Far Shore", "Names in the Sand", "When the Clock Stops"][index],
}));

export const AI_SERIES_DEMO_PROJECT: AISeriesProject = {
  id: "demo-preview",
  series_id: "demo-preview",
  title: "The Clockwork Tide",
  synopsis:
    "In a harbor city where the tides obey ancient clocks, a courier and a disgraced timekeeper uncover a machine that can rewrite the past.",
  logline:
    "When a hidden clock begins turning beneath her flooded city, a fearless courier must team up with its disgraced keeper before every stolen hour erases someone she loves.",
  genre: "Fantasy Adventure",
  format_type: "manhwa",
  art_style: "painterly_webtoon",
  cast: [
    {
      id: "demo-mira",
      character_id: "demo-mira",
      name: "Mira Vale",
      role: "protagonist",
      visual_summary:
        "A quick-witted harbor courier with a copper braid, storm-gray eyes, and a weathered teal coat.",
      hair_color: "Copper",
      eye_color: "Storm gray",
      clothing_palette: "Teal, brass, charcoal",
      signature_traits: ["Brass compass", "Copper braid", "Fearless"],
      voice_id: "en-US-AriaNeural",
      gender: "female",
    },
    {
      id: "demo-orin",
      character_id: "demo-orin",
      name: "Orin Wren",
      role: "supporting",
      visual_summary:
        "A former clockkeeper with silver-streaked hair, ink-stained gloves, and a cracked pocket watch.",
      hair_color: "Black with silver",
      eye_color: "Amber",
      clothing_palette: "Indigo, cream, bronze",
      signature_traits: ["Cracked pocket watch", "Ink-stained gloves"],
      voice_id: "en-GB-RyanNeural",
      gender: "male",
    },
    {
      id: "demo-keeper",
      character_id: "demo-keeper",
      name: "The Keeper",
      role: "mentor",
      visual_summary:
        "An elderly archivist in layered linen robes, carrying a ring of keys that never stop ticking.",
      hair_color: "White",
      eye_color: "Blue",
      clothing_palette: "Sand, bronze, midnight blue",
      signature_traits: ["Clockwork key ring", "Quiet voice"],
      gender: "neutral",
    },
  ],
  world_bible: {
    setting: "A coastal city built around a tidal clockwork engine.",
    magic_system: {
      name: "Borrowed Hours",
      rule: "Time can be moved between people, but it can never be created.",
      visualCue: "Blue light marks restored time; red light marks time owed.",
    },
    continuityRules: [
      "The harbor tide changes only when the city bell rings.",
      "Mira's brass compass points toward lost places, not north.",
      "Every clock runs seven minutes behind the hidden engine.",
    ],
    keyLocations: ["Old Harbor", "The Bell Archive", "North Lantern Bridge"],
  },
  total_sessions: 2,
  chapters_per_session: 3,
  panels_per_chapter: 4,
  total_episodes: 6,
  pacing: "dynamic",
  image_model: "flux-anime",
  storyboard_model: "gemini-2.5-flash",
  voice_model: "edge-tts",
  sessions: [
    {
      id: "demo-season-1",
      session_number: 1,
      title: "Season 1 · The Drowned Clock",
      summary: "Mira discovers a clock that can steal hours from the living.",
      total_chapters: 3,
      chapters: demoChapters,
      status: "planning",
    },
    {
      id: "demo-season-2",
      session_number: 2,
      title: "Season 2 · The Far Shore",
      summary: "The clock's first keeper returns from beyond the harbor.",
      total_chapters: 3,
      chapters: secondSeasonChapters,
      status: "planning",
    },
  ],
  status: "planning",
};
