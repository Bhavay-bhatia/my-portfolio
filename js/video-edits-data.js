/**
 * Editable Video Editing Showcase Data
 * -----------------------------------
 * To add your real edits:
 * 1. Save video files inside `assets/videos/` (e.g., `assets/videos/my-edit.mp4`)
 *    OR paste a YouTube/Vimeo embed URL into `embedUrl`.
 * 2. Save thumbnails inside `assets/images/` and update `thumbnail`.
 * 3. Update `title`, `category`, `tool`, `duration`, and `description`.
 */
window.VIDEO_EDITS_DATA = {
  featuredEdit: {
    id: "featured-slot",
    badge: "Featured Showcase Slot · Replace With Your Edit",
    title: "[Featured Edit Title — Add Your Favorite Cut]",
    category: "Cinematic Storytelling",
    tool: "CapCut",
    duration: "--:--",
    description:
      "Placeholder showcase slot ready for your featured video edit. Drop an MP4 file into assets/videos/ or set an embed URL in js/video-edits-data.js to display your actual work here.",
    details: [
      { label: "Primary Software", value: "CapCut" },
      { label: "Editing Focus", value: "Visual pacing, transitions & storytelling" },
      { label: "Status", value: "Ready for your video file" }
    ],
    thumbnail: "assets/images/video-editing-preview.svg",
    videoSrc: null,
    embedUrl: null
  },

  edits: [
    {
      id: "edit-slot-01",
      code: "REEL 01",
      title: "[Edit Slot 01 — Cinematic Montage]",
      category: "Cinematic / Pacing",
      tool: "CapCut",
      duration: "--:--",
      thumbnail: "assets/images/film-slot-template.svg",
      description:
        "Editable slot for a cinematic montage or visual storytelling piece. Replace thumbnail and videoSrc in js/video-edits-data.js.",
      videoSrc: null,
      embedUrl: null
    },
    {
      id: "edit-slot-02",
      code: "REEL 02",
      title: "[Edit Slot 02 — Transition & Rhythm Cut]",
      category: "Transitions / Beat-Sync",
      tool: "CapCut",
      duration: "--:--",
      thumbnail: "assets/images/film-slot-template.svg",
      description:
        "Editable slot for a transition-focused or beat-synced edit. Add your local MP4 or embed link when ready.",
      videoSrc: null,
      embedUrl: null
    },
    {
      id: "edit-slot-03",
      code: "REEL 03",
      title: "[Edit Slot 03 — Short-Form Story]",
      category: "Short-Form / Visuals",
      tool: "CapCut",
      duration: "--:--",
      thumbnail: "assets/images/film-slot-template.svg",
      description:
        "Editable slot for a short-form reel or atmospheric visual cut. Easy to swap without touching HTML.",
      videoSrc: null,
      embedUrl: null
    },
    {
      id: "edit-slot-04",
      code: "REEL 04",
      title: "[Edit Slot 04 — Color & Look Practice]",
      category: "Color Grading Practice",
      tool: "DaVinci Resolve (Learning)",
      duration: "--:--",
      thumbnail: "assets/images/film-slot-template.svg",
      description:
        "Editable slot for DaVinci Resolve color grading practice clips or experimental edits.",
      videoSrc: null,
      embedUrl: null
    }
  ],

  workflowSteps: [
    {
      step: "01",
      title: "Footage Selection",
      summary:
        "Reviewing raw clips, marking usable moments, and organizing shots around the core mood or story."
    },
    {
      step: "02",
      title: "Cutting",
      summary:
        "Building the rough-to-fine assembly, trimming dead frames, and shaping pacing and rhythm."
    },
    {
      step: "03",
      title: "Transitions",
      summary:
        "Adding speed ramps, match cuts, and smooth motion transitions that connect scenes naturally."
    },
    {
      step: "04",
      title: "Color Grading",
      summary:
        "Balancing exposure and contrast in CapCut while practicing node-based look development in DaVinci Resolve."
    },
    {
      step: "05",
      title: "Sound Design",
      summary:
        "Layering music, whooshes, ambience, and beat-synced audio cues to give every cut weight."
    },
    {
      step: "06",
      title: "Final Export",
      summary:
        "Checking frame-by-frame polish, audio levels, and rendering clean high-bitrate exports."
    }
  ],

  comparison: {
    beforeImage: "assets/images/sample-before-raw.svg",
    beforeLabel: "Original Footage (Sample)",
    afterImage: "assets/images/sample-after-graded.svg",
    afterLabel: "Final Edited Grade (Sample)",
    note:
      "Interactive sample comparison demonstrating raw flat footage vs. graded cinematic framing. Replace beforeImage and afterImage in js/video-edits-data.js with your own screenshots."
  }
};
