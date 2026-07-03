export interface ThemeDefinition {
  id: string;
  name: string;
  preview: string[]; // Swatches colors: [background, accent, surface]
  isDark: boolean;
  vars: Record<string, string>;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: "midnight-purple",
    name: "Midnight Purple",
    isDark: true,
    preview: ["#0f0c29", "#6366f1", "#1a1730"],
    vars: {
      "--color-surface-high": "#1a1730",
      "--color-surface-mid": "#211e3a",
      "--island-bg-color": "rgba(30, 27, 60, 0.85)",
      "--color-primary": "#6366f1",
      "--color-text-primary": "#e2e0ff",
      "--default-bg-color": "#0f0c29",
      "--input-bg-color": "#1a1730",
      "--input-border-color": "#302b63",
      "--popup-bg-color": "rgba(30, 27, 60, 0.85)",
      "--popup-text-color": "#e2e0ff",
    },
  },
  {
    id: "ocean-deep",
    name: "Ocean Deep",
    isDark: true,
    preview: ["#0a1628", "#0ea5e9", "#0d2137"],
    vars: {
      "--color-surface-high": "#0d2137",
      "--color-surface-mid": "#112a46",
      "--island-bg-color": "rgba(13, 33, 55, 0.85)",
      "--color-primary": "#0ea5e9",
      "--color-text-primary": "#e0f2fe",
      "--default-bg-color": "#0a1628",
      "--input-bg-color": "#0d2137",
      "--input-border-color": "#112a46",
      "--popup-bg-color": "rgba(13, 33, 55, 0.85)",
      "--popup-text-color": "#e0f2fe",
    },
  },
  {
    id: "forest-night",
    name: "Forest Night",
    isDark: true,
    preview: ["#0d1f0f", "#22c55e", "#1a3320"],
    vars: {
      "--color-surface-high": "#1a3320",
      "--color-surface-mid": "#204028",
      "--island-bg-color": "rgba(26, 51, 32, 0.85)",
      "--color-primary": "#22c55e",
      "--color-text-primary": "#f0fdf4",
      "--default-bg-color": "#0d1f0f",
      "--input-bg-color": "#1a3320",
      "--input-border-color": "#204028",
      "--popup-bg-color": "rgba(26, 51, 32, 0.85)",
      "--popup-text-color": "#f0fdf4",
    },
  },
  {
    id: "sunset-rose",
    name: "Sunset Rose",
    isDark: true,
    preview: ["#1a0a14", "#f43f5e", "#2d0f20"],
    vars: {
      "--color-surface-high": "#2d0f20",
      "--color-surface-mid": "#3d132b",
      "--island-bg-color": "rgba(45, 15, 32, 0.85)",
      "--color-primary": "#f43f5e",
      "--color-text-primary": "#fff1f2",
      "--default-bg-color": "#1a0a14",
      "--input-bg-color": "#2d0f20",
      "--input-border-color": "#3d132b",
      "--popup-bg-color": "rgba(45, 15, 32, 0.85)",
      "--popup-text-color": "#fff1f2",
    },
  },
  {
    id: "nord",
    name: "Nord",
    isDark: true,
    preview: ["#2e3440", "#88c0d0", "#3b4252"],
    vars: {
      "--color-surface-high": "#3b4252",
      "--color-surface-mid": "#434c5e",
      "--island-bg-color": "rgba(59, 66, 82, 0.85)",
      "--color-primary": "#88c0d0",
      "--color-text-primary": "#eceff4",
      "--default-bg-color": "#2e3440",
      "--input-bg-color": "#3b4252",
      "--input-border-color": "#434c5e",
      "--popup-bg-color": "rgba(59, 66, 82, 0.85)",
      "--popup-text-color": "#eceff4",
    },
  },
  {
    id: "dracula",
    name: "Dracula",
    isDark: true,
    preview: ["#282a36", "#bd93f9", "#44475a"],
    vars: {
      "--color-surface-high": "#44475a",
      "--color-surface-mid": "#6272a4",
      "--island-bg-color": "rgba(68, 71, 90, 0.85)",
      "--color-primary": "#bd93f9",
      "--color-text-primary": "#f8f8f2",
      "--default-bg-color": "#282a36",
      "--input-bg-color": "#44475a",
      "--input-border-color": "#6272a4",
      "--popup-bg-color": "rgba(68, 71, 90, 0.85)",
      "--popup-text-color": "#f8f8f2",
    },
  },
  {
    id: "solarized-dark",
    name: "Solarized Dark",
    isDark: true,
    preview: ["#002b36", "#268bd2", "#073642"],
    vars: {
      "--color-surface-high": "#073642",
      "--color-surface-mid": "#586e75",
      "--island-bg-color": "rgba(7, 54, 66, 0.85)",
      "--color-primary": "#268bd2",
      "--color-text-primary": "#fdf6e3",
      "--default-bg-color": "#002b36",
      "--input-bg-color": "#073642",
      "--input-border-color": "#586e75",
      "--popup-bg-color": "rgba(7, 54, 66, 0.85)",
      "--popup-text-color": "#fdf6e3",
    },
  },
  {
    id: "light-minimal",
    name: "Light Minimal",
    isDark: false,
    preview: ["#ffffff", "#6366f1", "#f8fafc"],
    vars: {
      "--color-surface-high": "#f1f5f9",
      "--color-surface-mid": "#e2e8f0",
      "--island-bg-color": "rgba(248, 250, 252, 0.85)",
      "--color-primary": "#6366f1",
      "--color-text-primary": "#0f172a",
      "--default-bg-color": "#ffffff",
      "--input-bg-color": "#f8fafc",
      "--input-border-color": "#e2e8f0",
      "--popup-bg-color": "rgba(248, 250, 252, 0.85)",
      "--popup-text-color": "#0f172a",
    },
  },
];

export const applyTheme = (themeId: string | null) => {
  const root = document.documentElement;

  // Clear previous theme vars
  THEMES.forEach((t) => {
    Object.keys(t.vars).forEach((v) => {
      root.style.removeProperty(v);
    });
  });

  if (!themeId) {
    localStorage.removeItem("excalidraw-active-theme");
    return;
  }

  const selectedTheme = THEMES.find((t) => t.id === themeId);
  if (selectedTheme) {
    Object.entries(selectedTheme.vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    localStorage.setItem("excalidraw-active-theme", themeId);
  }
};

export const loadStoredTheme = () => {
  try {
    const stored = localStorage.getItem("excalidraw-active-theme");
    if (stored) {
      applyTheme(stored);
      return stored;
    }
  } catch (e) {
    console.error(e);
  }
  return null;
};
