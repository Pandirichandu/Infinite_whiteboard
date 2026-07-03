import React, { useState } from "react";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";

import { THEMES, applyTheme } from "../themes";

import "./ThemeStore.scss";

import type { ThemeDefinition } from "../themes";

interface ThemeStoreProps {
  onClose: () => void;
  onThemeChanged?: (theme: "light" | "dark") => void;
  currentThemeId: string | null;
  onSelectTheme: (themeId: string | null) => void;
}

export const ThemeStore = ({
  onClose,
  onThemeChanged,
  currentThemeId,
  onSelectTheme,
}: ThemeStoreProps) => {
  const [activeThemeId, setActiveThemeId] = useState<string | null>(
    currentThemeId,
  );

  const handleSelectTheme = (theme: ThemeDefinition | null) => {
    if (!theme) {
      applyTheme(null);
      onSelectTheme(null);
      setActiveThemeId(null);
      if (onThemeChanged) {
        onThemeChanged("light");
      }
    } else {
      applyTheme(theme.id);
      onSelectTheme(theme.id);
      setActiveThemeId(theme.id);
      if (onThemeChanged) {
        onThemeChanged(theme.isDark ? "dark" : "light");
      }
    }
  };

  return (
    <Dialog
      onCloseRequest={onClose}
      closeOnClickOutside
      title="Theme Store"
      size={640}
      className="theme-store-dialog"
    >
      <div className="theme-store-container">
        <p className="theme-store-subtitle">
          Personalize your whiteboard with premium curated color palettes.
        </p>

        <div className="theme-grid">
          {/* Default Theme Card */}
          <div
            className={`theme-card ${activeThemeId === null ? "active" : ""}`}
            onClick={() => handleSelectTheme(null)}
          >
            <div className="theme-card__swatches default-swatch">
              <span className="default-label">Default theme</span>
            </div>
            <div className="theme-card__name">System Default</div>
          </div>

          {/* Curated Themes */}
          {THEMES.map((theme) => (
            <div
              key={theme.id}
              className={`theme-card ${
                activeThemeId === theme.id ? "active" : ""
              }`}
              onClick={() => handleSelectTheme(theme)}
            >
              <div className="theme-card__swatches">
                {theme.preview.map((color, i) => (
                  <div
                    key={i}
                    className="swatch-color"
                    style={{ backgroundColor: color, flex: 1 }}
                  />
                ))}
              </div>
              <div className="theme-card__name">{theme.name}</div>
            </div>
          ))}
        </div>

        <div className="theme-store-footer">
          <button
            className="reset-button"
            onClick={() => handleSelectTheme(null)}
          >
            Reset to Default
          </button>
        </div>
      </div>
    </Dialog>
  );
};
export default ThemeStore;
