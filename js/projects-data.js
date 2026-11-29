/**
 * Centralized project data for the 3D Cover Flow Carousel, Full-Screen Modal (index.html),
 * and the dedicated Case Study page (case-study.html).
 */
window.PORTFOLIO_PROJECTS = {
  "flowguard-setu": {
    id: "flowguard-setu",
    number: "PROJECT 01",
    category: "AICTE Compliance & Document Verification",
    title: "FLOWGUARD / SETU",
    shortTitle: "FlowGuard / SETU",
    image: "assets/images/flowguard-setu-preview.svg",
    imageAlt:
      "FlowGuard / Setu illustrative prototype dashboard showing OCR extraction, anomaly flagging, and audit ledger",
    badge: "Prototype · Synthetic / Demo Data",
    overview:
      "An AICTE compliance and document verification prototype designed to improve institutional document workflows, verification and transparency.",
    disclaimer:
      "Prototype Notice: Operates on synthetic/demo data for workflow demonstration — not a live AICTE-integrated production platform.",
    problemStatement:
      "Institutional compliance and document verification workflows often involve repetitive manual checks, fragmented tracking, and limited audit visibility across reviewers.",
    proposedSolution:
      "A structured verification pipeline combining OCR-assisted data extraction, rule-based anomaly flagging, human-in-the-loop sign-off, role-based access control, and persistent audit logs.",
    features: [
      "OCR-assisted document extraction",
      "Human-assisted document verification",
      "Anomaly detection and flagging",
      "Role-based access control",
      "Audit tracking",
      "Document workflow management"
    ],
    techStack: ["Python", "FastAPI", "Next.js", "PostgreSQL", "Redis", "Docker"],
    contribution:
      "[Editable] Add your specific backend, OCR pipeline, API, or database contributions here.",
    gallery: [
      {
        src: "assets/images/flowguard-setu-preview.svg",
        caption:
          "Illustrative prototype UI preview: OCR extraction, anomaly flagging, and audit ledger (synthetic demo data)."
      }
    ],
    githubUrl: null,
    liveUrl: null
  },

  "heritage-xr": {
    id: "heritage-xr",
    number: "PROJECT 02",
    category: "WebXR / Extended Reality / Heritage Technology",
    title: "Heritage XR — WebXR Monument Intelligence & Tourist Safety Platform",
    shortTitle: "Heritage XR",
    image: "assets/images/heritage-xr-preview.svg",
    imageAlt:
      "Heritage XR monument illustration overlaid with glowing cyan Three.js wireframe reconstruction and safe corridor HUD",
    badge: "WebXR Flagship · Live Demo",
    overview:
      "Heritage XR is an immersive heritage exploration and tourist safety platform designed to make historical monuments more accessible, understandable and engaging. It combines 3D monument visualization, multilingual historical storytelling and tourist safety information to enhance the visitor experience.",
    disclaimer:
      "Scope Distinction: Real integrations include Google Maps links, interactive Leaflet/Google map layers, device camera access, and browser Web Speech API synthesis. Simulated safety scores, patrol telemetry, SOS panic beacon alerts, and 3D wireframe monument reconstructions in the prototype use bundled sample data (lib/data.js) rather than live police dispatch or real-time photogrammetry services.",
    problemStatement:
      "Tourists visiting weathered historical monuments often struggle to visualize original architectural details, understand ancient inscriptions across language barriers, and locate verified safe corridors or emergency helplines.",
    proposedSolution:
      "A browser-based WebXR monument intelligence and safety companion featuring interactive Three.js wireframe reconstruction, 8-language Web Speech narration, Google Maps/Leaflet exploration, and a Tourist Safety Dashboard.",
    featureGroups: [
      {
        title: "1. AI WebXR Camera & 3D Reconstruction",
        items: [
          "Interactive camera scanning experience with targeting reticle and HUD overlay",
          "Three.js-powered WebGL 3D monument visualization",
          "Luminous cyan (0x00E5FF) wireframe reconstruction views",
          "Interactive rotation, zoom, and solid/wireframe inspection via OrbitControls"
        ]
      },
      {
        title: "2. Multilingual Historical Storytelling",
        items: [
          "Historical context and deciphered script narratives (e.g., Brahmi & Vatteluttu)",
          "Support for 8 languages: English, Hindi, Tamil, Telugu, Kannada, Bengali, Spanish, and French",
          "Browser-based speech synthesis via the Web Speech API"
        ]
      },
      {
        title: "3. Tourist Safety Dashboard",
        items: [
          "Heritage destination selection (Hampi, Thanjavur, Sanchi, Konark, Ajanta)",
          "Tourist safety information and safe corridor route guidance",
          "Local Tourist Police station details and filterable emergency helpline directory",
          "Prototype SOS interface with simulated dispatch feedback"
        ]
      },
      {
        title: "4. Interactive Maps",
        items: [
          "Google Maps API & Leaflet.js map integration",
          "Streets, Terrain, and Satellite layer toggles",
          "Monument pins and direct external Google Maps navigation links"
        ]
      }
    ],
    techStack: [
      "Next.js 14",
      "React 18",
      "Three.js",
      "WebGL",
      "Google Maps API",
      "Leaflet.js",
      "Vanilla CSS",
      "Web Speech API",
      "Vercel"
    ],
    contribution:
      "[Editable: Specify your exact contributions to Heritage XR — e.g., Three.js 3D wireframe canvas, AR camera UI, multilingual speech module, or Tourist Safety Dashboard.]",
    gallery: [
      {
        src: "assets/images/heritage-xr-preview.svg",
        caption:
          "Illustrative WebXR 3D wireframe reconstruction & Safe Tourist Corridor HUD overview."
      },
      {
        src: "assets/images/heritage/hampi-pillar.jpg",
        caption: "Hampi monument visual asset sourced from Bhavay-bhatia/heritage-AR (public/images)."
      },
      {
        src: "assets/images/heritage/brihadeeswarar.jpg",
        caption: "Brihadeeswarar Temple visual asset sourced from Bhavay-bhatia/heritage-AR (public/images)."
      },
      {
        src: "assets/images/heritage/konark-sun.jpg",
        caption: "Konark Sun Temple visual asset sourced from Bhavay-bhatia/heritage-AR (public/images)."
      }
    ],
    githubUrl: "https://github.com/Bhavay-bhatia/heritage-AR",
    liveUrl: "https://heritage-ar-woad.vercel.app/"
  },

  "nagar-darpan": {
    id: "nagar-darpan",
    number: "PROJECT 03",
    category: "Civic Technology | Geo-fenced Infrastructure Platform | Urban Governance",
    title: "Nagar Darpan",
    shortTitle: "Nagar Darpan",
    image: "assets/images/nagar-darpan-preview.svg",
    imageAlt:
      "Nagar Darpan geospatial 1 km grid visualization showing an active 3x3 civic ward boundary and glowing urban infrastructure pins",
    badge: "1 km Geo-Fenced Grid · Live Demo",
    overview:
      "Nagar Darpan is a geo-fenced civic platform that helps citizens discover nearby infrastructure projects using a 1 km grid-based system. By displaying relevant local development information, the platform helps citizens understand ongoing infrastructure projects, development timelines and responsible authorities. Its goal is to improve transparency, civic awareness and accountability in urban governance.",
    disclaimer:
      "Prototype Scope: Uses a client-side sample dataset of civic infrastructure projects across Indian urban wards (Roads, Hospitals, Bridges, Schools) alongside real OpenStreetMap Nominatim ward search and ArcGIS/Leaflet interactive map layers.",
    problemStatement:
      "Citizens rarely have a single, location-aware way to see what public infrastructure work is happening in their immediate neighborhood, who the responsible authority is, or what the expected timeline and progress look like.",
    proposedSolution:
      "A geo-fenced 1 km grid civic platform that scopes map discovery and project listings to a citizen's local 3x3 ward neighborhood, surfacing clear project statuses, timelines, budgets, and responsible authorities on an interactive map.",
    gridMechanism: [
      "Divides geographic coordinates into deterministic grid blocks using 0.009° latitude (~1 km) and 0.01° longitude base steps (scalable from 1 km to 5 km).",
      "Maps every citizen location and infrastructure site to discrete grid indices and block IDs (e.g., B-1KM-latIdx-lngIdx).",
      "Evaluates a 3×3 active ward neighborhood around the user's or searched coordinate so nearby infrastructure projects stay focused and relevant.",
      "Renders the surrounding grid rectangles over the Leaflet map and snaps admin-added project pins cleanly to block centroids."
    ],
    features: [
      "Geo-fenced 1 km grid-based local infrastructure discovery (adjustable 1–5 km radius)",
      "Interactive Leaflet map with color-coded category markers (Roads, Hospitals, Bridges, Schools)",
      "Ward & city exploration across India via OpenStreetMap Nominatim search and quick hubs",
      "Project detail view with development timeline, progress indicator, budget, and responsible authority",
      "Direct Google Maps site navigation, citizen rating UI, and issue-reporting interface",
      "Admin block-snap placement view tracking project counts inside each grid block"
    ],
    techStack: [
      "React 18",
      "Vite 5",
      "Leaflet",
      "React Leaflet",
      "React Router",
      "OpenStreetMap Nominatim",
      "CSS3",
      "Vercel"
    ],
    contribution:
      "[Editable: Add your exact role and contributions to Nagar Darpan — e.g., 1 km grid utility logic, Leaflet interactive map, dashboard filtering, or project details/admin views.]",
    indiaInnovates:
      "Presented Nagar Darpan as part of India Innovates, highlighting geo-fenced civic transparency and local infrastructure accountability.",
    gallery: [
      {
        src: "assets/images/nagar-darpan-preview.svg",
        caption:
          "Illustrative smart-city 1 km geo-fenced 3×3 ward grid & infrastructure marker visualization."
      }
    ],
    githubUrl: "https://github.com/Bhavay-bhatia/NagarDarpan-V2",
    liveUrl: "https://nagardarpanoff.vercel.app/"
  }
};
