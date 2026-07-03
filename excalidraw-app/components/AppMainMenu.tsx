import {
  loginIcon,
  ExcalLogo,
  eyeIcon,
  palette,
} from "@excalidraw/excalidraw/components/icons";
import { MainMenu } from "@excalidraw/excalidraw/index";
import React from "react";

import { isDevEnv } from "@excalidraw/common";

import type { Theme } from "@excalidraw/element/types";

import { LanguageList } from "../app-language/LanguageList";
import { isExcalidrawPlusSignedUser } from "../app_constants";

import { saveDebugState } from "./DebugCanvas";

const homeIcon = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

export const AppMainMenu: React.FC<{
  onCollabDialogOpen: () => any;
  isCollaborating: boolean;
  isCollabEnabled: boolean;
  theme: Theme | "system";
  refresh: () => void;
  onThemeStoreOpen: () => void;
  onDashboardOpen: () => void;
  onVersionHistoryOpen: () => void;
  onPluginMarketplaceOpen: () => void;
  onPluginSidebarOpen: () => void;
  onRichExportOpen: (tab: "pdf" | "pptx" | "mermaid" | "plantuml") => void;
}> = React.memo((props) => {
  return (
    <MainMenu>
      <MainMenu.DefaultItems.LoadScene />
      <MainMenu.DefaultItems.SaveToActiveFile />
      <MainMenu.DefaultItems.Export />
      <MainMenu.DefaultItems.SaveAsImage />
      <MainMenu.Separator />
      <MainMenu.Item
        icon={<span>📄</span>}
        onSelect={() => props.onRichExportOpen("pdf")}
      >
        Export as PDF
      </MainMenu.Item>
      <MainMenu.Item
        icon={<span>📊</span>}
        onSelect={() => props.onRichExportOpen("pptx")}
      >
        Export as PPTX
      </MainMenu.Item>
      <MainMenu.Item
        icon={<span>🔱</span>}
        onSelect={() => props.onRichExportOpen("mermaid")}
      >
        Export as Mermaid
      </MainMenu.Item>
      <MainMenu.Item
        icon={<span>🪐</span>}
        onSelect={() => props.onRichExportOpen("plantuml")}
      >
        Export as PlantUML
      </MainMenu.Item>
      <MainMenu.Separator />
      {props.isCollabEnabled && (
        <MainMenu.DefaultItems.LiveCollaborationTrigger
          isCollaborating={props.isCollaborating}
          onSelect={() => props.onCollabDialogOpen()}
        />
      )}
      <MainMenu.DefaultItems.CommandPalette className="highlighted" />
      <MainMenu.DefaultItems.SearchMenu />
      <MainMenu.DefaultItems.Help />
      <MainMenu.DefaultItems.ClearCanvas />
      <MainMenu.Separator />
      <MainMenu.ItemLink
        icon={ExcalLogo}
        href={`${
          import.meta.env.VITE_APP_PLUS_LP
        }/plus?utm_source=excalidraw&utm_medium=app&utm_content=hamburger`}
        className=""
      >
        Excalidraw+
      </MainMenu.ItemLink>
      <MainMenu.DefaultItems.Socials />
      <MainMenu.ItemLink
        icon={loginIcon}
        href={`${import.meta.env.VITE_APP_PLUS_APP}${
          isExcalidrawPlusSignedUser ? "" : "/sign-up"
        }?utm_source=signin&utm_medium=app&utm_content=hamburger`}
        className="highlighted"
      >
        {isExcalidrawPlusSignedUser ? "Sign in" : "Sign up"}
      </MainMenu.ItemLink>
      {isDevEnv() && (
        <MainMenu.Item
          icon={eyeIcon}
          onSelect={() => {
            if (window.visualDebug) {
              delete window.visualDebug;
              saveDebugState({ enabled: false });
            } else {
              window.visualDebug = { data: [] };
              saveDebugState({ enabled: true });
            }
            props?.refresh();
          }}
        >
          Visual Debug
        </MainMenu.Item>
      )}
      <MainMenu.Separator />
      <MainMenu.Item icon={homeIcon} onSelect={() => props.onDashboardOpen()}>
        Home Dashboard
      </MainMenu.Item>
      <MainMenu.Item icon={palette} onSelect={() => props.onThemeStoreOpen()}>
        Theme Store
      </MainMenu.Item>
      <MainMenu.Item
        icon={
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        }
        onSelect={() => props.onVersionHistoryOpen()}
      >
        Version History
      </MainMenu.Item>
      <MainMenu.Item
        icon={<span>🧩</span>}
        onSelect={() => props.onPluginMarketplaceOpen()}
      >
        Plugin Marketplace
      </MainMenu.Item>
      <MainMenu.Item
        icon={<span>🔌</span>}
        onSelect={() => props.onPluginSidebarOpen()}
      >
        Active Extensions
      </MainMenu.Item>
      <MainMenu.DefaultItems.Preferences />
      <MainMenu.DefaultItems.ToggleTheme allowSystemTheme theme={props.theme} />
      <MainMenu.ItemCustom>
        <LanguageList style={{ width: "100%" }} />
      </MainMenu.ItemCustom>
      <MainMenu.DefaultItems.ChangeCanvasBackground />
    </MainMenu>
  );
});
