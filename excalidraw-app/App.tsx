import {
  Excalidraw,
  LiveCollaborationTrigger,
  TTDDialogTrigger,
  CaptureUpdateAction,
  reconcileElements,
  useEditorInterface,
  ExcalidrawAPIProvider,
  useExcalidrawAPI,
} from "@excalidraw/excalidraw";
import { trackEvent } from "@excalidraw/excalidraw/analytics";
import { getDefaultAppState } from "@excalidraw/excalidraw/appState";
import {
  CommandPalette,
  DEFAULT_CATEGORIES,
} from "@excalidraw/excalidraw/components/CommandPalette/CommandPalette";
import { ErrorDialog } from "@excalidraw/excalidraw/components/ErrorDialog";
import { OverwriteConfirmDialog } from "@excalidraw/excalidraw/components/OverwriteConfirm/OverwriteConfirm";
import { openConfirmModal } from "@excalidraw/excalidraw/components/OverwriteConfirm/OverwriteConfirmState";
import { ShareableLinkDialog } from "@excalidraw/excalidraw/components/ShareableLinkDialog";
import Trans from "@excalidraw/excalidraw/components/Trans";
import {
  APP_NAME,
  EVENT,
  VERSION_TIMEOUT,
  debounce,
  getVersion,
  getFrame,
  isTestEnv,
  preventUnload,
  resolvablePromise,
  isRunningInIframe,
  isDevEnv,
} from "@excalidraw/common";
import polyfill from "@excalidraw/excalidraw/polyfill";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useMemo,
} from "react";
import { loadFromBlob } from "@excalidraw/excalidraw/data/blob";
import { t } from "@excalidraw/excalidraw/i18n";

import {
  GithubIcon,
  XBrandIcon,
  DiscordIcon,
  ExcalLogo,
  usersIcon,
  exportToPlus,
  share,
  youtubeIcon,
} from "@excalidraw/excalidraw/components/icons";
import { isElementLink } from "@excalidraw/element";
import {
  bumpElementVersions,
  restoreAppState,
  restoreElements,
} from "@excalidraw/excalidraw/data/restore";
import { newElementWith } from "@excalidraw/element";
import { isInitializedImageElement } from "@excalidraw/element";
import clsx from "clsx";
import {
  parseLibraryTokensFromUrl,
  useHandleLibrary,
} from "@excalidraw/excalidraw/data/library";

import type { RemoteExcalidrawElement } from "@excalidraw/excalidraw/data/reconcile";
import type { RestoredDataState } from "@excalidraw/excalidraw/data/restore";
import type {
  FileId,
  NonDeletedExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type {
  AppState,
  ExcalidrawImperativeAPI,
  BinaryFiles,
  ExcalidrawInitialDataState,
  UIAppState,
  ExcalidrawProps,
} from "@excalidraw/excalidraw/types";
import type { ResolutionType } from "@excalidraw/common/utility-types";
import type { ResolvablePromise } from "@excalidraw/common/utils";

import type { ExcalidrawElement } from "@excalidraw/element/types";

import CustomStats from "./CustomStats";
import {
  Provider,
  useAtom,
  useAtomValue,
  useAtomWithInitialValue,
  appJotaiStore,
} from "./app-jotai";
import {
  FIREBASE_STORAGE_PREFIXES,
  isExcalidrawPlusSignedUser,
  STORAGE_KEYS,
  SYNC_BROWSER_TABS_TIMEOUT,
} from "./app_constants";
import Collab, {
  collabAPIAtom,
  isCollaboratingAtom,
  isOfflineAtom,
} from "./collab/Collab";
import { AppFooter } from "./components/AppFooter";
import { AppMainMenu } from "./components/AppMainMenu";
import { AppWelcomeScreen } from "./components/AppWelcomeScreen";
import {
  ExportToExcalidrawPlus,
  exportToExcalidrawPlus,
} from "./components/ExportToExcalidrawPlus";
import { TopErrorBoundary } from "./components/TopErrorBoundary";

import {
  exportToBackend,
  getCollaborationLinkData,
  importFromBackend,
  isCollaborationLink,
} from "./data";

import { updateStaleImageStatuses } from "./data/FileManager";
import { FileStatusStore } from "./data/fileStatusStore";
import {
  importFromLocalStorage,
  importUsernameFromLocalStorage,
} from "./data/localStorage";

import { loadFilesFromFirebase } from "./data/firebase";
import {
  LibraryIndexedDBAdapter,
  LibraryLocalStorageMigrationAdapter,
  LocalData,
  localStorageQuotaExceededAtom,
} from "./data/LocalData";
import { isBrowserStorageStateNewer } from "./data/tabSync";
import { ShareDialog, shareDialogStateAtom } from "./share/ShareDialog";
import CollabError, { collabErrorIndicatorAtom } from "./collab/CollabError";
import { useHandleAppTheme } from "./useHandleAppTheme";
import { getPreferredLanguage } from "./app-language/language-detector";
import { useAppLangCode } from "./app-language/language-state";
import DebugCanvas, {
  debugRenderer,
  isVisualDebuggerEnabled,
  loadSavedDebugState,
} from "./components/DebugCanvas";
import { AIComponents } from "./components/AI";
import { AISidebar } from "./components/AISidebar";
import { TableUI } from "./components/TableUI";
import { SlidePanel } from "./components/SlidePanel";
import { PDFImportUI } from "./components/PDFImportUI";
import { CommentsUI } from "./components/CommentsUI";
import { ExcalidrawPlusIframeExport } from "./ExcalidrawPlusIframeExport";
import { ThemeStore } from "./components/ThemeStore";
import { THEMES, loadStoredTheme } from "./themes";
import { HomeDashboard } from "./components/HomeDashboard/HomeDashboard";

import { saveProject } from "./data/projects";
import { EmojiReactionsLayer } from "./components/EmojiReactions/EmojiReactionsLayer";
import { EmojiReactionBar } from "./components/EmojiReactions/EmojiReactionBar";
import { VersionHistoryPanel } from "./components/VersionHistory/VersionHistoryPanel";
import { saveVersion } from "./data/versionHistory";
import { PluginManager } from "./plugins/PluginManager";
import { PluginMarketplace } from "./components/PluginMarketplace/PluginMarketplace";
import { PluginSidebar } from "./components/PluginMarketplace/PluginSidebar";
import { RichExportDialog } from "./components/RichExportDialog/RichExportDialog";
import { ExcalidrawPlusPromoBanner } from "./components/ExcalidrawPlusPromoBanner";
import { AppSidebar } from "./components/AppSidebar";

import "./index.scss";

import type { Project } from "./data/projects";
import type { PluginAPI } from "./plugins/PluginManager";
import type { CollabAPI } from "./collab/Collab";

polyfill();

window.EXCALIDRAW_THROTTLE_RENDER = true;

declare global {
  interface BeforeInstallPromptEventChoiceResult {
    outcome: "accepted" | "dismissed";
  }

  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<BeforeInstallPromptEventChoiceResult>;
  }

  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

let pwaEvent: BeforeInstallPromptEvent | null = null;

// Adding a listener outside of the component as it may (?) need to be
// subscribed early to catch the event.
//
// Also note that it will fire only if certain heuristics are met (user has
// used the app for some time, etc.)
window.addEventListener(
  "beforeinstallprompt",
  (event: BeforeInstallPromptEvent) => {
    // prevent Chrome <= 67 from automatically showing the prompt
    event.preventDefault();
    // cache for later use
    pwaEvent = event;
  },
);

let isSelfEmbedding = false;

if (window.self !== window.top) {
  try {
    const parentUrl = new URL(document.referrer);
    const currentUrl = new URL(window.location.href);
    if (parentUrl.origin === currentUrl.origin) {
      isSelfEmbedding = true;
    }
  } catch (error) {
    // ignore
  }
}

const shareableLinkConfirmDialog = {
  title: t("overwriteConfirm.modal.shareableLink.title"),
  description: (
    <Trans
      i18nKey="overwriteConfirm.modal.shareableLink.description"
      bold={(text) => <strong>{text}</strong>}
      br={() => <br />}
    />
  ),
  actionLabel: t("overwriteConfirm.modal.shareableLink.button"),
  color: "danger",
} as const;

const initializeScene = async (opts: {
  collabAPI: CollabAPI | null;
  excalidrawAPI: ExcalidrawImperativeAPI;
}): Promise<
  { scene: ExcalidrawInitialDataState | null } & (
    | { isExternalScene: true; id: string; key: string }
    | { isExternalScene: false; id?: null; key?: null }
  )
> => {
  const searchParams = new URLSearchParams(window.location.search);
  const id = searchParams.get("id");
  const jsonBackendMatch = window.location.hash.match(
    /^#json=([a-zA-Z0-9_-]+),([a-zA-Z0-9_-]+)$/,
  );
  const externalUrlMatch = window.location.hash.match(/^#url=(.*)$/);

  const localDataState = importFromLocalStorage();

  let scene: Omit<
    RestoredDataState,
    // we're not storing files in the scene database/localStorage, and instead
    // fetch them async from a different store
    "files"
  > & {
    scrollToContent?: boolean;
  } = {
    elements: restoreElements(localDataState?.elements, null, {
      repairBindings: true,
      deleteInvisibleElements: true,
    }),
    appState: restoreAppState(localDataState?.appState, null),
  };

  let roomLinkData = getCollaborationLinkData(window.location.href);
  const isExternalScene = !!(id || jsonBackendMatch || roomLinkData);
  if (isExternalScene) {
    if (
      // don't prompt if scene is empty
      !scene.elements.length ||
      // don't prompt for collab scenes because we don't override local storage
      roomLinkData ||
      // otherwise, prompt whether user wants to override current scene
      (await openConfirmModal(shareableLinkConfirmDialog))
    ) {
      if (jsonBackendMatch) {
        const imported = await importFromBackend(
          jsonBackendMatch[1],
          jsonBackendMatch[2],
        );

        scene = {
          elements: bumpElementVersions(
            restoreElements(imported.elements, null, {
              repairBindings: true,
              deleteInvisibleElements: true,
            }),
            localDataState?.elements,
          ),
          appState: restoreAppState(
            imported.appState,
            // local appState when importing from backend to ensure we restore
            // localStorage user settings which we do not persist on server.
            localDataState?.appState,
          ),
        };
      }
      scene.scrollToContent = true;
      if (!roomLinkData) {
        window.history.replaceState({}, APP_NAME, window.location.origin);
      }
    } else {
      // https://github.com/excalidraw/excalidraw/issues/1919
      if (document.hidden) {
        return new Promise((resolve, reject) => {
          window.addEventListener(
            "focus",
            () => initializeScene(opts).then(resolve).catch(reject),
            {
              once: true,
            },
          );
        });
      }

      roomLinkData = null;
      window.history.replaceState({}, APP_NAME, window.location.origin);
    }
  } else if (externalUrlMatch) {
    window.history.replaceState({}, APP_NAME, window.location.origin);

    const url = externalUrlMatch[1];
    try {
      const request = await fetch(window.decodeURIComponent(url));
      const data = await loadFromBlob(await request.blob(), null, null);
      if (
        !scene.elements.length ||
        (await openConfirmModal(shareableLinkConfirmDialog))
      ) {
        return { scene: data, isExternalScene };
      }
    } catch (error: any) {
      return {
        scene: {
          appState: {
            errorMessage: t("alerts.invalidSceneUrl"),
          },
        },
        isExternalScene,
      };
    }
  }

  if (roomLinkData && opts.collabAPI) {
    const { excalidrawAPI } = opts;

    const scene = await opts.collabAPI.startCollaboration(roomLinkData);

    return {
      // when collaborating, the state may have already been updated at this
      // point (we may have received updates from other clients), so reconcile
      // elements and appState with existing state
      scene: {
        ...scene,
        appState: {
          ...restoreAppState(
            {
              ...scene?.appState,
              theme: localDataState?.appState?.theme || scene?.appState?.theme,
            },
            excalidrawAPI.getAppState(),
          ),
          // necessary if we're invoking from a hashchange handler which doesn't
          // go through App.initializeScene() that resets this flag
          isLoading: false,
        },
        elements: reconcileElements(
          scene?.elements || [],
          excalidrawAPI.getSceneElementsIncludingDeleted() as RemoteExcalidrawElement[],
          excalidrawAPI.getAppState(),
        ),
      },
      isExternalScene: true,
      id: roomLinkData.roomId,
      key: roomLinkData.roomKey,
    };
  } else if (scene) {
    return isExternalScene && jsonBackendMatch
      ? {
          scene,
          isExternalScene,
          id: jsonBackendMatch[1],
          key: jsonBackendMatch[2],
        }
      : { scene, isExternalScene: false };
  }
  return { scene: null, isExternalScene: false };
};

const ExcalidrawWrapper = () => {
  const excalidrawAPI = useExcalidrawAPI();

  const [errorMessage, setErrorMessage] = useState("");
  const isCollabDisabled = isRunningInIframe();

  const { editorTheme, appTheme, setAppTheme } = useHandleAppTheme();

  const [langCode, setLangCode] = useAppLangCode();

  const editorInterface = useEditorInterface();

  const isViewOnlyRole = () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("role") === "view") {
      return true;
    }
    const hash = window.location.hash;
    if (hash && hash.includes("role=view")) {
      return true;
    }
    return false;
  };

  const [isViewOnly, setIsViewOnly] = useState(isViewOnlyRole);

  useEffect(() => {
    const checkRole = () => {
      setIsViewOnly(isViewOnlyRole());
    };
    window.addEventListener("hashchange", checkRole);
    window.addEventListener("popstate", checkRole);
    return () => {
      window.removeEventListener("hashchange", checkRole);
      window.removeEventListener("popstate", checkRole);
    };
  }, []);

  const [currentThemeId, setCurrentThemeId] = useState<string | null>(() => {
    return localStorage.getItem("excalidraw-active-theme");
  });
  const [isThemeStoreOpen, setIsThemeStoreOpen] = useState(false);
  const [isAISidebarOpen, setIsAISidebarOpen] = useState(false);
  const [isTableDialogOpen, setIsTableDialogOpen] = useState(false);
  const [isSlidePanelOpen, setIsSlidePanelOpen] = useState(false);
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isPlacingComment, setIsPlacingComment] = useState(false);

  useLayoutEffect(() => {
    loadStoredTheme();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        setIsThemeStoreOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSelectThemeId = (themeId: string | null) => {
    setCurrentThemeId(themeId);
    if (excalidrawAPI) {
      if (themeId) {
        const theme = THEMES.find((t) => t.id === themeId);
        if (theme && theme.vars["--default-bg-color"]) {
          excalidrawAPI.updateScene({
            appState: {
              viewBackgroundColor: theme.vars["--default-bg-color"],
            },
          });
        }
      } else {
        excalidrawAPI.updateScene({
          appState: {
            viewBackgroundColor: editorTheme === "dark" ? "#121212" : "#ffffff",
          },
        });
      }
    }
  };

  const [currentProjectId, setCurrentProjectId] = useState<string | null>(
    () => {
      return localStorage.getItem("excalidraw-current-project-id");
    },
  );
  const [showDashboard, setShowDashboard] = useState<boolean>(() => {
    return !localStorage.getItem("excalidraw-current-project-id");
  });

  const debouncedAutoSave = useMemo(
    () =>
      debounce(
        (
          id: string,
          name: string,
          elements: readonly ExcalidrawElement[],
          appState: AppState,
          files: BinaryFiles,
        ) => {
          saveProject(id, name, [...elements], appState, files).catch((err) => {
            console.error("Auto-save failed:", err);
          });
        },
        1500,
      ),
    [],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key === "Home") {
        event.preventDefault();
        setShowDashboard((prev) => !prev);
      }
      if (event.key === "Escape" && showDashboard && currentProjectId) {
        event.preventDefault();
        setShowDashboard(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showDashboard, currentProjectId]);

  const handleNewCanvas = () => {
    const newId = `proj-${Date.now()}`;
    setCurrentProjectId(newId);
    localStorage.setItem("excalidraw-current-project-id", newId);

    if (excalidrawAPI) {
      excalidrawAPI.updateScene({
        elements: [],
        appState: {
          ...getDefaultAppState(),
          name: "Untitled Whiteboard",
        },
      });
    }
    setShowDashboard(false);
  };

  const handleLoadProject = (project: Project) => {
    setCurrentProjectId(project.id);
    localStorage.setItem("excalidraw-current-project-id", project.id);

    if (excalidrawAPI) {
      excalidrawAPI.updateScene({
        elements: project.elements,
        appState: {
          ...getDefaultAppState(),
          ...project.appState,
          name: project.name,
        },
      });
    }
    setShowDashboard(false);
  };

  const handleLoadTemplate = (template: any) => {
    const newId = `proj-${Date.now()}`;
    setCurrentProjectId(newId);
    localStorage.setItem("excalidraw-current-project-id", newId);

    if (excalidrawAPI) {
      excalidrawAPI.updateScene({
        elements: template.elements,
        appState: {
          ...getDefaultAppState(),
          name: template.title,
        },
      });
    }
    setShowDashboard(false);
  };

  // initial state
  // ---------------------------------------------------------------------------

  const initialStatePromiseRef = useRef<{
    promise: ResolvablePromise<ExcalidrawInitialDataState | null>;
  }>({ promise: null! });
  if (!initialStatePromiseRef.current.promise) {
    initialStatePromiseRef.current.promise =
      resolvablePromise<ExcalidrawInitialDataState | null>();
  }

  const debugCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    trackEvent("load", "frame", getFrame());
    // Delayed so that the app has a time to load the latest SW
    setTimeout(() => {
      trackEvent("load", "version", getVersion());
    }, VERSION_TIMEOUT);
  }, []);

  const [, setShareDialogState] = useAtom(shareDialogStateAtom);
  const [collabAPI] = useAtom(collabAPIAtom);
  const [isCollaborating] = useAtomWithInitialValue(isCollaboratingAtom, () => {
    return isCollaborationLink(window.location.href);
  });
  const collabError = useAtomValue(collabErrorIndicatorAtom);

  const [reactions, setReactions] = useState<any[]>([]);
  const lastMousePosRef = useRef({
    x: window.innerWidth / 2,
    y: window.innerHeight * 0.7,
  });

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      lastMousePosRef.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    if (!collabAPI) {
      return;
    }
    collabAPI.onEmojiReaction = (reaction: any) => {
      const x = (reaction.x / 100) * window.innerWidth;
      const y = (reaction.y / 100) * window.innerHeight;

      setReactions((prev) => [
        ...prev,
        {
          id: reaction.id,
          emoji: reaction.emoji,
          x,
          y,
          username: reaction.username,
          color: reaction.color,
          isPixel: true,
        },
      ]);

      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
      }, 2500);
    };

    return () => {
      if (collabAPI) {
        collabAPI.onEmojiReaction = undefined;
      }
    };
  }, [collabAPI]);

  const handleReact = useCallback(
    (emoji: string) => {
      const id = `react-${Date.now()}-${Math.random()}`;
      const x = lastMousePosRef.current.x;
      const y = lastMousePosRef.current.y;

      setReactions((prev) => [
        ...prev,
        {
          id,
          emoji,
          x,
          y,
          username: "You",
          color: currentThemeId ? "#6366f1" : "#8b5cf6",
          isPixel: true,
        },
      ]);

      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== id));
      }, 2500);

      if (
        collabAPI &&
        collabAPI.isCollaborating() &&
        collabAPI.broadcastEmojiReaction
      ) {
        const pctX = (x / window.innerWidth) * 100;
        const pctY = (y / window.innerHeight) * 100;
        collabAPI.broadcastEmojiReaction(emoji, pctX, pctY);
      }
    },
    [collabAPI, currentThemeId],
  );

  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<any | null>(null);
  const [actualStateBeforePreview, setActualStateBeforePreview] = useState<
    any | null
  >(null);
  const lastSavedHashRef = useRef("");

  // Periodically save versions every 5 minutes if canvas changed
  useEffect(() => {
    if (!currentProjectId || !excalidrawAPI) {
      return;
    }

    const interval = setInterval(async () => {
      const elements = excalidrawAPI.getSceneElements();
      const hash = JSON.stringify(
        elements
          .filter((el: any) => !el.isDeleted)
          .map((el: any) => ({ id: el.id, version: el.version })),
      );
      if (hash === lastSavedHashRef.current) {
        return;
      }

      try {
        const appState = excalidrawAPI.getAppState();
        const files = excalidrawAPI.getFiles();
        await saveVersion(
          currentProjectId,
          elements,
          appState,
          files,
          "Auto-save",
        );
        lastSavedHashRef.current = hash;
      } catch (err) {
        console.error("Auto-version save failed:", err);
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [currentProjectId, excalidrawAPI]);

  // Save version before action helper
  const saveVersionBeforeAction = useCallback(
    async (label: string) => {
      if (!currentProjectId || !excalidrawAPI) {
        return;
      }
      try {
        const elements = excalidrawAPI.getSceneElements();
        const appState = excalidrawAPI.getAppState();
        const files = excalidrawAPI.getFiles();
        await saveVersion(currentProjectId, elements, appState, files, label);
        lastSavedHashRef.current = JSON.stringify(
          elements
            .filter((el: any) => !el.isDeleted)
            .map((el: any) => ({ id: el.id, version: el.version })),
        );
      } catch (err) {
        console.warn("Failed to auto-save version before action:", err);
      }
    },
    [currentProjectId, excalidrawAPI],
  );

  // Key listener for Ctrl+Shift+H
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.ctrlKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "h" &&
        !["INPUT", "TEXTAREA"].includes(
          (event.target as HTMLElement).tagName,
        ) &&
        !(event.target as HTMLElement).isContentEditable
      ) {
        event.preventDefault();
        setIsVersionHistoryOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handlePreviewVersion = useCallback(
    async (version: any | null) => {
      if (!excalidrawAPI) {
        return;
      }

      if (!version) {
        if (actualStateBeforePreview) {
          excalidrawAPI.updateScene({
            elements: actualStateBeforePreview.elements,
            appState: {
              ...actualStateBeforePreview.appState,
              viewModeEnabled: false,
            },
          });
          setActualStateBeforePreview(null);
        }
        setPreviewVersion(null);
        return;
      }

      if (!actualStateBeforePreview) {
        setActualStateBeforePreview({
          elements: excalidrawAPI.getSceneElements(),
          appState: excalidrawAPI.getAppState(),
        });
      }

      excalidrawAPI.updateScene({
        elements: version.elements,
        appState: {
          ...excalidrawAPI.getAppState(),
          viewBackgroundColor: version.appState.viewBackgroundColor,
          theme: version.appState.theme,
          viewModeEnabled: true,
        },
      });
      setPreviewVersion(version);
    },
    [excalidrawAPI, actualStateBeforePreview],
  );

  const handleRestoreVersion = useCallback(
    async (version: any) => {
      if (!excalidrawAPI || !currentProjectId) {
        return;
      }

      const currentElements = actualStateBeforePreview
        ? actualStateBeforePreview.elements
        : excalidrawAPI.getSceneElements();
      const currentAppState = actualStateBeforePreview
        ? actualStateBeforePreview.appState
        : excalidrawAPI.getAppState();
      const currentFiles = excalidrawAPI.getFiles();

      await saveVersion(
        currentProjectId,
        currentElements,
        currentAppState,
        currentFiles,
        "Before restore",
      );

      excalidrawAPI.updateScene({
        elements: version.elements,
        appState: {
          ...excalidrawAPI.getAppState(),
          viewBackgroundColor: version.appState.viewBackgroundColor,
          theme: version.appState.theme,
          viewModeEnabled: false,
        },
      });

      setPreviewVersion(null);
      setActualStateBeforePreview(null);
      setIsVersionHistoryOpen(false);
    },
    [excalidrawAPI, currentProjectId, actualStateBeforePreview],
  );

  const handleCancelPreview = useCallback(() => {
    handlePreviewVersion(null);
  }, [handlePreviewVersion]);

  const [isPluginMarketplaceOpen, setIsPluginMarketplaceOpen] = useState(false);
  const [isPluginSidebarOpen, setIsPluginSidebarOpen] = useState(false);
  const [pluginManager, setPluginManager] = useState<PluginManager | null>(
    null,
  );
  const [richExportTab, setRichExportTab] = useState<
    "pdf" | "pptx" | "mermaid" | "plantuml" | null
  >(null);

  useEffect(() => {
    if (!excalidrawAPI) {
      return;
    }

    const api: PluginAPI = {
      getElements: () => excalidrawAPI.getSceneElements(),
      updateScene: (data) => excalidrawAPI.updateScene(data as any),
      showToast: (msg, type = "info") => {
        excalidrawAPI.setToast({ message: msg });
      },
      setStorage: async (pluginId, key, value) => {
        const { set } = await import("idb-keyval");
        await set(`plugin-storage-${pluginId}-${key}`, value);
      },
      getStorage: async (pluginId, key) => {
        const { get } = await import("idb-keyval");
        return await get(`plugin-storage-${pluginId}-${key}`);
      },
    };

    const pm = new PluginManager(api, () => {
      forceRefresh((prev) => !prev);
    });
    setPluginManager(pm);
  }, [excalidrawAPI]);

  useHandleLibrary({
    excalidrawAPI,
    adapter: LibraryIndexedDBAdapter,
    // TODO maybe remove this in several months (shipped: 24-03-11)
    migrationAdapter: LibraryLocalStorageMigrationAdapter,
  });

  const [, forceRefresh] = useState(false);

  useEffect(() => {
    if (isDevEnv()) {
      const debugState = loadSavedDebugState();

      if (debugState.enabled && !window.visualDebug) {
        window.visualDebug = {
          data: [],
        };
      } else {
        delete window.visualDebug;
      }
      forceRefresh((prev) => !prev);
    }
  }, [excalidrawAPI]);

  // ---------------------------------------------------------------------------
  // Hoisted loadImages
  // ---------------------------------------------------------------------------
  const loadImages = useCallback(
    (data: ResolutionType<typeof initializeScene>, isInitialLoad = false) => {
      if (!data.scene || !excalidrawAPI) {
        return;
      }

      if (collabAPI?.isCollaborating()) {
        if (data.scene.elements) {
          collabAPI
            .fetchImageFilesFromFirebase({
              elements: data.scene.elements,
              forceFetchFiles: true,
            })
            .then(({ loadedFiles, erroredFiles }) => {
              excalidrawAPI.addFiles(loadedFiles);
              updateStaleImageStatuses({
                excalidrawAPI,
                erroredFiles,
                elements: excalidrawAPI.getSceneElementsIncludingDeleted(),
              });
            });
        }
      } else {
        const fileIds =
          data.scene.elements?.reduce((acc, element) => {
            if (isInitializedImageElement(element)) {
              return acc.concat(element.fileId);
            }
            return acc;
          }, [] as FileId[]) || [];

        if (data.isExternalScene) {
          if (fileIds.length) {
            // Direct Firebase call (not through FileManager), so track manually
            FileStatusStore.updateStatuses(
              fileIds.map((id) => [id, "loading"]),
            );
          }
          loadFilesFromFirebase(
            `${FIREBASE_STORAGE_PREFIXES.shareLinkFiles}/${data.id}`,
            data.key,
            fileIds,
          ).then(({ loadedFiles, erroredFiles }) => {
            excalidrawAPI.addFiles(loadedFiles);
            updateStaleImageStatuses({
              excalidrawAPI,
              erroredFiles,
              elements: excalidrawAPI.getSceneElementsIncludingDeleted(),
            });
            FileStatusStore.updateStatuses([
              ...loadedFiles.map((f) => [f.id, "loaded"] as [FileId, "loaded"]),
              ...[...erroredFiles.keys()].map(
                (id) => [id, "error"] as [FileId, "error"],
              ),
            ]);
          });
        } else if (isInitialLoad) {
          if (fileIds.length) {
            LocalData.fileStorage
              .getFiles(fileIds)
              .then(async ({ loadedFiles, erroredFiles }) => {
                if (loadedFiles.length) {
                  excalidrawAPI.addFiles(loadedFiles);
                }
                updateStaleImageStatuses({
                  excalidrawAPI,
                  erroredFiles,
                  elements: excalidrawAPI.getSceneElementsIncludingDeleted(),
                });
              });
          }
          // on fresh load, clear unused files from IDB (from previous
          // session)
          LocalData.fileStorage.clearObsoleteFiles({
            currentFileIds: fileIds,
          });
        }
      }
    },
    [collabAPI, excalidrawAPI],
  );

  useEffect(() => {
    if (!excalidrawAPI || (!isCollabDisabled && !collabAPI)) {
      return;
    }

    initializeScene({ collabAPI, excalidrawAPI }).then(async (data) => {
      loadImages(data, /* isInitialLoad */ true);
      initialStatePromiseRef.current.promise.resolve(data.scene);
    });

    const onHashChange = async (event: HashChangeEvent) => {
      event.preventDefault();
      const libraryUrlTokens = parseLibraryTokensFromUrl();
      if (!libraryUrlTokens) {
        if (
          collabAPI?.isCollaborating() &&
          !isCollaborationLink(window.location.href)
        ) {
          collabAPI.stopCollaboration(false);
        }
        excalidrawAPI.updateScene({ appState: { isLoading: true } });

        initializeScene({ collabAPI, excalidrawAPI }).then((data) => {
          loadImages(data);
          if (data.scene) {
            excalidrawAPI.updateScene({
              elements: restoreElements(data.scene.elements, null, {
                repairBindings: true,
              }),
              appState: restoreAppState(data.scene.appState, null),
              captureUpdate: CaptureUpdateAction.IMMEDIATELY,
            });
          }
        });
      }
    };

    const syncData = debounce(() => {
      if (isTestEnv()) {
        return;
      }
      if (
        !document.hidden &&
        ((collabAPI && !collabAPI.isCollaborating()) || isCollabDisabled)
      ) {
        // don't sync if local state is newer or identical to browser state
        if (isBrowserStorageStateNewer(STORAGE_KEYS.VERSION_DATA_STATE)) {
          const localDataState = importFromLocalStorage();
          const username = importUsernameFromLocalStorage();
          setLangCode(getPreferredLanguage());
          excalidrawAPI.updateScene({
            ...localDataState,
            captureUpdate: CaptureUpdateAction.NEVER,
          });
          LibraryIndexedDBAdapter.load().then((data) => {
            if (data) {
              excalidrawAPI.updateLibrary({
                libraryItems: data.libraryItems,
              });
            }
          });
          collabAPI?.setUsername(username || "");
        }

        if (isBrowserStorageStateNewer(STORAGE_KEYS.VERSION_FILES)) {
          const elements = excalidrawAPI.getSceneElementsIncludingDeleted();
          const currFiles = excalidrawAPI.getFiles();
          const fileIds =
            elements?.reduce((acc, element) => {
              if (
                isInitializedImageElement(element) &&
                // only load and update images that aren't already loaded
                !currFiles[element.fileId]
              ) {
                return acc.concat(element.fileId);
              }
              return acc;
            }, [] as FileId[]) || [];
          if (fileIds.length) {
            LocalData.fileStorage
              .getFiles(fileIds)
              .then(({ loadedFiles, erroredFiles }) => {
                if (loadedFiles.length) {
                  excalidrawAPI.addFiles(loadedFiles);
                }
                updateStaleImageStatuses({
                  excalidrawAPI,
                  erroredFiles,
                  elements: excalidrawAPI.getSceneElementsIncludingDeleted(),
                });
              });
          }
        }
      }
    }, SYNC_BROWSER_TABS_TIMEOUT);

    const onUnload = () => {
      LocalData.flushSave();
    };

    const visibilityChange = (event: FocusEvent | Event) => {
      if (event.type === EVENT.BLUR || document.hidden) {
        LocalData.flushSave();
      }
      if (
        event.type === EVENT.VISIBILITY_CHANGE ||
        event.type === EVENT.FOCUS
      ) {
        syncData();
      }
    };

    window.addEventListener(EVENT.HASHCHANGE, onHashChange, false);
    window.addEventListener(EVENT.UNLOAD, onUnload, false);
    window.addEventListener(EVENT.BLUR, visibilityChange, false);
    document.addEventListener(EVENT.VISIBILITY_CHANGE, visibilityChange, false);
    window.addEventListener(EVENT.FOCUS, visibilityChange, false);
    return () => {
      window.removeEventListener(EVENT.HASHCHANGE, onHashChange, false);
      window.removeEventListener(EVENT.UNLOAD, onUnload, false);
      window.removeEventListener(EVENT.BLUR, visibilityChange, false);
      window.removeEventListener(EVENT.FOCUS, visibilityChange, false);
      document.removeEventListener(
        EVENT.VISIBILITY_CHANGE,
        visibilityChange,
        false,
      );
    };
  }, [isCollabDisabled, collabAPI, excalidrawAPI, setLangCode, loadImages]);

  useEffect(() => {
    const unloadHandler = (event: BeforeUnloadEvent) => {
      LocalData.flushSave();

      if (
        excalidrawAPI &&
        LocalData.fileStorage.shouldPreventUnload(
          excalidrawAPI.getSceneElements(),
        )
      ) {
        if (import.meta.env.VITE_APP_DISABLE_PREVENT_UNLOAD !== "true") {
          preventUnload(event);
        } else {
          console.warn(
            "preventing unload disabled (VITE_APP_DISABLE_PREVENT_UNLOAD)",
          );
        }
      }
    };
    window.addEventListener(EVENT.BEFORE_UNLOAD, unloadHandler);
    return () => {
      window.removeEventListener(EVENT.BEFORE_UNLOAD, unloadHandler);
    };
  }, [excalidrawAPI]);

  const onChange = (
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => {
    if (collabAPI?.isCollaborating()) {
      collabAPI.syncElements(elements);
    }

    // this check is redundant, but since this is a hot path, it's best
    // not to evaludate the nested expression every time
    if (!LocalData.isSavePaused()) {
      LocalData.save(elements, appState, files, () => {
        if (excalidrawAPI) {
          let didChange = false;

          const elements = excalidrawAPI
            .getSceneElementsIncludingDeleted()
            .map((element) => {
              if (
                LocalData.fileStorage.shouldUpdateImageElementStatus(element)
              ) {
                const newElement = newElementWith(element, { status: "saved" });
                if (newElement !== element) {
                  didChange = true;
                }
                return newElement;
              }
              return element;
            });

          if (didChange) {
            excalidrawAPI.updateScene({
              elements,
              captureUpdate: CaptureUpdateAction.NEVER,
            });
          }
        }
      });
    }

    if (currentProjectId) {
      debouncedAutoSave(
        currentProjectId,
        appState.name || "Untitled Whiteboard",
        elements,
        appState,
        files,
      );
    }

    // Render the debug scene if the debug canvas is available
    if (debugCanvasRef.current && excalidrawAPI) {
      debugRenderer(
        debugCanvasRef.current,
        appState,
        elements,
        window.devicePixelRatio,
      );
    }
  };

  const [latestShareableLink, setLatestShareableLink] = useState<string | null>(
    null,
  );

  const onExportToBackend = async (
    exportedElements: readonly NonDeletedExcalidrawElement[],
    appState: Partial<AppState>,
    files: BinaryFiles,
  ) => {
    if (exportedElements.length === 0) {
      throw new Error(t("alerts.cannotExportEmptyCanvas"));
    }
    try {
      const { url, errorMessage } = await exportToBackend(
        exportedElements,
        {
          ...appState,
          viewBackgroundColor: appState.exportBackground
            ? appState.viewBackgroundColor
            : getDefaultAppState().viewBackgroundColor,
        },
        files,
      );

      if (errorMessage) {
        throw new Error(errorMessage);
      }

      if (url) {
        setLatestShareableLink(url);
      }
    } catch (error: any) {
      if (error.name !== "AbortError") {
        const { width, height } = appState;
        console.error(error, {
          width,
          height,
          devicePixelRatio: window.devicePixelRatio,
        });
        throw new Error(error.message);
      }
    }
  };

  const renderCustomStats = (
    elements: readonly NonDeletedExcalidrawElement[],
    appState: UIAppState,
  ) => {
    return (
      <CustomStats
        setToast={(message) => excalidrawAPI!.setToast({ message })}
        appState={appState}
        elements={elements}
      />
    );
  };

  const isOffline = useAtomValue(isOfflineAtom);

  const localStorageQuotaExceeded = useAtomValue(localStorageQuotaExceededAtom);

  const onCollabDialogOpen = useCallback(
    () => setShareDialogState({ isOpen: true, type: "collaborationOnly" }),
    [setShareDialogState],
  );

  // ---------------------------------------------------------------------------
  // onExport — intercepts file save to wait for pending image loads
  // ---------------------------------------------------------------------------
  const onExport: Required<ExcalidrawProps>["onExport"] = useCallback(
    async function* () {
      let snapshot = FileStatusStore.getSnapshot();
      const { pending, total } = FileStatusStore.getPendingCount(
        snapshot.value,
      );
      if (pending === 0) {
        return;
      }

      // Yield initial progress
      yield {
        type: "progress",
        progress: (total - pending) / total,
        message: `Loading images (${total - pending}/${total})...`,
      };

      // Wait for all pending images to finish
      while (true) {
        snapshot = await FileStatusStore.pull(snapshot.version);
        const { pending: nowPending, total: nowTotal } =
          FileStatusStore.getPendingCount(snapshot.value);

        yield {
          type: "progress",
          progress: (nowTotal - nowPending) / nowTotal,
          message: `Loading images (${nowTotal - nowPending}/${nowTotal})...`,
        };

        if (nowPending === 0) {
          await new Promise((r) => setTimeout(r, 500));
          yield {
            type: "progress",
            message: `Preparing export...`,
          };
          return;
        }
      }
    },
    [],
  );

  // const onExport = () => {
  //   return new Promise((r) => setTimeout(r, 2500));
  //   // console.log("onExport");
  // };

  // browsers generally prevent infinite self-embedding, there are
  // cases where it still happens, and while we disallow self-embedding
  // by not whitelisting our own origin, this serves as an additional guard
  if (isSelfEmbedding) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          height: "100%",
        }}
      >
        <h1>I'm not a pretzel!</h1>
      </div>
    );
  }

  const ExcalidrawPlusCommand = {
    label: "Excalidraw+",
    category: DEFAULT_CATEGORIES.links,
    predicate: true,
    icon: <div style={{ width: 14 }}>{ExcalLogo}</div>,
    keywords: ["plus", "cloud", "server"],
    perform: () => {
      window.open(
        `${
          import.meta.env.VITE_APP_PLUS_LP
        }/plus?utm_source=excalidraw&utm_medium=app&utm_content=command_palette`,
        "_blank",
      );
    },
  };
  const ExcalidrawPlusAppCommand = {
    label: "Sign up",
    category: DEFAULT_CATEGORIES.links,
    predicate: true,
    icon: <div style={{ width: 14 }}>{ExcalLogo}</div>,
    keywords: [
      "excalidraw",
      "plus",
      "cloud",
      "server",
      "signin",
      "login",
      "signup",
    ],
    perform: () => {
      window.open(
        `${
          import.meta.env.VITE_APP_PLUS_APP
        }?utm_source=excalidraw&utm_medium=app&utm_content=command_palette`,
        "_blank",
      );
    },
  };

  return (
    <div
      style={{ height: "100%" }}
      className={clsx("excalidraw-app", {
        "is-collaborating": isCollaborating,
      })}
    >
      <Excalidraw
        viewModeEnabled={isViewOnly}
        onChange={onChange}
        onExport={onExport}
        initialData={initialStatePromiseRef.current.promise}
        isCollaborating={isCollaborating}
        onPointerUpdate={collabAPI?.onPointerUpdate}
        UIOptions={{
          canvasActions: {
            toggleTheme: true,
            export: {
              onExportToBackend,
              renderCustomUI: excalidrawAPI
                ? (elements, appState, files) => {
                    return (
                      <ExportToExcalidrawPlus
                        elements={elements}
                        appState={appState}
                        files={files}
                        name={excalidrawAPI.getName()}
                        onError={(error) => {
                          excalidrawAPI?.updateScene({
                            appState: {
                              errorMessage: error.message,
                            },
                          });
                        }}
                        onSuccess={() => {
                          excalidrawAPI.updateScene({
                            appState: { openDialog: null },
                          });
                        }}
                      />
                    );
                  }
                : undefined,
            },
          },
        }}
        langCode={langCode}
        renderCustomStats={renderCustomStats}
        detectScroll={false}
        handleKeyboardGlobally={true}
        autoFocus={true}
        theme={editorTheme}
        onThemeChange={setAppTheme}
        renderTopRightUI={(isMobile) => {
          const badge = isViewOnly ? (
            <div
              style={{
                padding: "0.25rem 0.75rem",
                backgroundColor: "rgba(225, 29, 72, 0.95)",
                color: "#ffffff",
                borderRadius: "100px",
                fontSize: "0.8rem",
                fontWeight: 600,
                marginRight: "0.5rem",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                backdropFilter: "blur(4px)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                verticalAlign: "middle",
              }}
            >
              <span style={{ fontSize: "0.9rem" }}>👁️</span> View Only
            </div>
          ) : null;

          const aiButton = !isViewOnly ? (
            <button
              className="btn btn--ai"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "var(--button-gray-1, #e9ecef)",
                border: "1px solid var(--button-gray-2, #ced4da)",
                cursor: "pointer",
                marginRight: "0.5rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "background 0.2s",
                fontSize: "1.2rem",
                verticalAlign: "middle",
              }}
              onClick={() => setIsAISidebarOpen(true)}
              title="AI Diagram Generator"
            >
              🤖
            </button>
          ) : null;

          const tableButton = !isViewOnly ? (
            <button
              className="btn btn--table"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "var(--button-gray-1, #e9ecef)",
                border: "1px solid var(--button-gray-2, #ced4da)",
                cursor: "pointer",
                marginRight: "0.5rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "background 0.2s",
                fontSize: "1.2rem",
                verticalAlign: "middle",
              }}
              onClick={() => setIsTableDialogOpen(true)}
              title="Insert Table"
            >
              📊
            </button>
          ) : null;

          const slideButton = !isViewOnly ? (
            <button
              className="btn btn--slide"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "var(--button-gray-1, #e9ecef)",
                border: "1px solid var(--button-gray-2, #ced4da)",
                cursor: "pointer",
                marginRight: "0.5rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "background 0.2s",
                fontSize: "1.2rem",
                verticalAlign: "middle",
              }}
              onClick={() => setIsSlidePanelOpen(true)}
              title="Show Slide Deck"
            >
              🖼️
            </button>
          ) : null;

          const pdfButton = !isViewOnly ? (
            <button
              className="btn btn--pdf"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "var(--button-gray-1, #e9ecef)",
                border: "1px solid var(--button-gray-2, #ced4da)",
                cursor: "pointer",
                marginRight: "0.5rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "background 0.2s",
                fontSize: "1.2rem",
                verticalAlign: "middle",
              }}
              onClick={() => pdfFileInputRef.current?.click()}
              title="Import PDF Pages"
            >
              📄
            </button>
          ) : null;

          const historyButton = !isViewOnly ? (
            <button
              className="btn btn--history"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "var(--button-gray-1, #e9ecef)",
                border: "1px solid var(--button-gray-2, #ced4da)",
                cursor: "pointer",
                marginRight: "0.5rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "background 0.2s",
                fontSize: "1.2rem",
                verticalAlign: "middle",
              }}
              onClick={() => setIsVersionHistoryOpen((prev) => !prev)}
              title="Version History"
            >
              🕒
            </button>
          ) : null;

          const commentButton = !isViewOnly ? (
            <button
              className="btn btn--comment"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: isPlacingComment ? "var(--color-brand, #6366f1)" : "var(--button-gray-1, #e9ecef)",
                border: "1px solid var(--button-gray-2, #ced4da)",
                cursor: "pointer",
                marginRight: "0.5rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "background 0.2s",
                fontSize: "1.2rem",
                verticalAlign: "middle",
                color: isPlacingComment ? "#ffffff" : "inherit",
              }}
              onClick={() => setIsPlacingComment(!isPlacingComment)}
              title="Add Comment Pin"
            >
              💬
            </button>
          ) : null;

          if (isMobile || !collabAPI || isCollabDisabled) {
            return (
              <div
                className="excalidraw-ui-top-right"
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "center",
                  pointerEvents: "auto",
                  position: "fixed",
                  top: "16px",
                  right: "16px",
                  zIndex: 9999,
                }}
              >
                {badge}
                {aiButton}
                {tableButton}
                {slideButton}
                {pdfButton}
                {historyButton}
                {commentButton}
              </div>
            );
          }

          return (
            <div
              className="excalidraw-ui-top-right"
              style={{
                display: "flex",
                gap: "0.5rem",
                alignItems: "center",
                pointerEvents: "auto",
                position: "fixed",
                top: "16px",
                right: "16px",
                zIndex: 9999,
              }}
            >
                {badge}
                {aiButton}
                {tableButton}
                {slideButton}
                {pdfButton}
                {historyButton}
                {commentButton}
              {excalidrawAPI?.getEditorInterface().formFactor === "desktop" && (
                <ExcalidrawPlusPromoBanner
                  isSignedIn={isExcalidrawPlusSignedUser}
                />
              )}

              {collabError.message && <CollabError collabError={collabError} />}
              <LiveCollaborationTrigger
                isCollaborating={isCollaborating}
                onSelect={() => {
                  saveVersionBeforeAction("Before sharing");
                  setShareDialogState({ isOpen: true, type: "share" });
                }}
                editorInterface={editorInterface}
              />
            </div>
          );
        }}
        onLinkOpen={(element, event) => {
          if (element.link && isElementLink(element.link)) {
            event.preventDefault();
            excalidrawAPI?.scrollToContent(element.link, { animate: true });
          }
        }}
      >
        <AppMainMenu
          onCollabDialogOpen={onCollabDialogOpen}
          isCollaborating={isCollaborating}
          isCollabEnabled={!isCollabDisabled}
          theme={appTheme}
          refresh={() => forceRefresh((prev) => !prev)}
          onThemeStoreOpen={() => setIsThemeStoreOpen(true)}
          onDashboardOpen={() => setShowDashboard(true)}
          onVersionHistoryOpen={() => setIsVersionHistoryOpen(true)}
          onPluginMarketplaceOpen={() => setIsPluginMarketplaceOpen(true)}
          onPluginSidebarOpen={() => setIsPluginSidebarOpen(true)}
          onRichExportOpen={(tab) => setRichExportTab(tab)}
        />
        <AppWelcomeScreen
          onCollabDialogOpen={onCollabDialogOpen}
          isCollabEnabled={!isCollabDisabled}
        />
        <OverwriteConfirmDialog>
          <OverwriteConfirmDialog.Actions.ExportToImage />
          <OverwriteConfirmDialog.Actions.SaveToDisk />
          {excalidrawAPI && (
            <OverwriteConfirmDialog.Action
              title={t("overwriteConfirm.action.excalidrawPlus.title")}
              actionLabel={t("overwriteConfirm.action.excalidrawPlus.button")}
              onClick={() => {
                exportToExcalidrawPlus(
                  excalidrawAPI.getSceneElements(),
                  excalidrawAPI.getAppState(),
                  excalidrawAPI.getFiles(),
                  excalidrawAPI.getName(),
                );
              }}
            >
              {t("overwriteConfirm.action.excalidrawPlus.description")}
            </OverwriteConfirmDialog.Action>
          )}
        </OverwriteConfirmDialog>
        <AppFooter onChange={() => excalidrawAPI?.refresh()} />
        {excalidrawAPI && <AIComponents excalidrawAPI={excalidrawAPI} />}
        {excalidrawAPI && (
          <AISidebar
            isOpen={isAISidebarOpen}
            onClose={() => setIsAISidebarOpen(false)}
            excalidrawAPI={excalidrawAPI}
          />
        )}
        {excalidrawAPI && (
          <TableUI
            excalidrawAPI={excalidrawAPI}
            isDialogOpen={isTableDialogOpen}
            onCloseDialog={() => setIsTableDialogOpen(false)}
            elements={excalidrawAPI.getSceneElements()}
          />
        )}
        {excalidrawAPI && (
          <SlidePanel
            isOpen={isSlidePanelOpen}
            onClose={() => setIsSlidePanelOpen(false)}
            excalidrawAPI={excalidrawAPI}
            elements={excalidrawAPI.getSceneElements()}
          />
        )}
        {excalidrawAPI && (
          <PDFImportUI
            excalidrawAPI={excalidrawAPI}
            fileInputRef={pdfFileInputRef}
          />
        )}
        {excalidrawAPI && (
          <CommentsUI
            excalidrawAPI={excalidrawAPI}
            isPlacingComment={isPlacingComment}
            setIsPlacingComment={setIsPlacingComment}
            elements={excalidrawAPI.getSceneElements()}
          />
        )}

        <TTDDialogTrigger />
        {isCollaborating && isOffline && (
          <div className="alertalert--warning">
            {t("alerts.collabOfflineWarning")}
          </div>
        )}
        {localStorageQuotaExceeded && (
          <div className="alert alert--danger">
            {t("alerts.localStorageQuotaExceeded")}
          </div>
        )}
        {latestShareableLink && (
          <ShareableLinkDialog
            link={latestShareableLink}
            onCloseRequest={() => setLatestShareableLink(null)}
            setErrorMessage={setErrorMessage}
          />
        )}
        {excalidrawAPI && !isCollabDisabled && (
          <Collab excalidrawAPI={excalidrawAPI} />
        )}

        <ShareDialog
          collabAPI={collabAPI}
          onExportToBackend={async () => {
            if (excalidrawAPI) {
              try {
                await saveVersionBeforeAction("Before export");
                await onExportToBackend(
                  excalidrawAPI.getSceneElements(),
                  excalidrawAPI.getAppState(),
                  excalidrawAPI.getFiles(),
                );
              } catch (error: any) {
                setErrorMessage(error.message);
              }
            }
          }}
        />

        {isThemeStoreOpen && (
          <ThemeStore
            onClose={() => setIsThemeStoreOpen(false)}
            onThemeChanged={(newTheme) => setAppTheme(newTheme)}
            currentThemeId={currentThemeId}
            onSelectTheme={handleSelectThemeId}
          />
        )}

        {showDashboard && (
          <HomeDashboard
            onClose={() => setShowDashboard(false)}
            onNewCanvas={handleNewCanvas}
            onLoadProject={handleLoadProject}
            onLoadTemplate={handleLoadTemplate}
            hasActiveProject={!!currentProjectId}
          />
        )}

        <EmojiReactionsLayer reactions={reactions} />
        {!showDashboard && <EmojiReactionBar onReact={handleReact} />}

        {isVersionHistoryOpen && currentProjectId && (
          <VersionHistoryPanel
            projectId={currentProjectId}
            excalidrawAPI={excalidrawAPI}
            onClose={() => {
              setIsVersionHistoryOpen(false);
              handleCancelPreview();
            }}
            onPreview={handlePreviewVersion}
            onRestore={handleRestoreVersion}
            currentPreviewVersionId={previewVersion?.id}
          />
        )}

        {previewVersion && (
          <div className="version-preview-banner">
            <span>
              Currently previewing version:{" "}
              <strong>{previewVersion.label}</strong> (
              {new Date(previewVersion.timestamp).toLocaleString()})
            </span>
            <div className="banner-actions">
              <button
                className="restore-btn"
                onClick={() => handleRestoreVersion(previewVersion)}
              >
                Restore This Version
              </button>
              <button className="back-btn" onClick={handleCancelPreview}>
                Back to Current
              </button>
            </div>
          </div>
        )}

        {isPluginMarketplaceOpen && pluginManager && (
          <PluginMarketplace
            pluginManager={pluginManager}
            onClose={() => setIsPluginMarketplaceOpen(false)}
            refresh={() => forceRefresh((prev) => !prev)}
          />
        )}

        {isPluginSidebarOpen && pluginManager && (
          <PluginSidebar
            pluginManager={pluginManager}
            excalidrawAPI={excalidrawAPI}
            onClose={() => setIsPluginSidebarOpen(false)}
          />
        )}

        {richExportTab && (
          <RichExportDialog
            excalidrawAPI={excalidrawAPI}
            initialTab={richExportTab}
            onClose={() => setRichExportTab(null)}
          />
        )}

        <AppSidebar />

        {errorMessage && (
          <ErrorDialog onClose={() => setErrorMessage("")}>
            {errorMessage}
          </ErrorDialog>
        )}

        <CommandPalette
          customCommandPaletteItems={[
            {
              label: "Export as PDF Document",
              category: DEFAULT_CATEGORIES.export,
              keywords: ["export", "pdf", "save", "download", "print"],
              icon: "📄",
              perform: () => setRichExportTab("pdf"),
            },
            {
              label: "Export as PPTX Slide",
              category: DEFAULT_CATEGORIES.export,
              keywords: [
                "export",
                "pptx",
                "powerpoint",
                "google slides",
                "presentation",
              ],
              icon: "📊",
              perform: () => setRichExportTab("pptx"),
            },
            {
              label: "Export as Mermaid Flowchart",
              category: DEFAULT_CATEGORIES.export,
              keywords: ["export", "mermaid", "flowchart", "diagram", "code"],
              icon: "🔱",
              perform: () => setRichExportTab("mermaid"),
            },
            {
              label: "Export as PlantUML Diagram",
              category: DEFAULT_CATEGORIES.export,
              keywords: ["export", "plantuml", "uml", "diagram", "code"],
              icon: "🪐",
              perform: () => setRichExportTab("plantuml"),
            },
            {
              label: "Open Plugin Marketplace",
              category: DEFAULT_CATEGORIES.app,
              keywords: [
                "plugin",
                "marketplace",
                "store",
                "extension",
                "install",
              ],
              icon: "🧩",
              perform: () => setIsPluginMarketplaceOpen(true),
            },
            {
              label: "Toggle Extensions Panel",
              category: DEFAULT_CATEGORIES.app,
              keywords: [
                "plugin",
                "sidebar",
                "extensions",
                "json",
                "snap",
                "slides",
              ],
              icon: "🔌",
              perform: () => setIsPluginSidebarOpen((prev) => !prev),
            },
            {
              label: t("labels.liveCollaboration"),
              category: DEFAULT_CATEGORIES.app,
              keywords: [
                "team",
                "multiplayer",
                "share",
                "public",
                "session",
                "invite",
              ],
              icon: usersIcon,
              perform: () => {
                setShareDialogState({
                  isOpen: true,
                  type: "collaborationOnly",
                });
              },
            },
            {
              label: t("roomDialog.button_stopSession"),
              category: DEFAULT_CATEGORIES.app,
              predicate: () => !!collabAPI?.isCollaborating(),
              keywords: [
                "stop",
                "session",
                "end",
                "leave",
                "close",
                "exit",
                "collaboration",
              ],
              perform: () => {
                if (collabAPI) {
                  collabAPI.stopCollaboration();
                  if (!collabAPI.isCollaborating()) {
                    setShareDialogState({ isOpen: false });
                  }
                }
              },
            },
            {
              label: t("labels.share"),
              category: DEFAULT_CATEGORIES.app,
              predicate: true,
              icon: share,
              keywords: [
                "link",
                "shareable",
                "readonly",
                "export",
                "publish",
                "snapshot",
                "url",
                "collaborate",
                "invite",
              ],
              perform: async () => {
                setShareDialogState({ isOpen: true, type: "share" });
              },
            },
            {
              label: "GitHub",
              icon: GithubIcon,
              category: DEFAULT_CATEGORIES.links,
              predicate: true,
              keywords: [
                "issues",
                "bugs",
                "requests",
                "report",
                "features",
                "social",
                "community",
              ],
              perform: () => {
                window.open(
                  "https://github.com/excalidraw/excalidraw",
                  "_blank",
                  "noopener noreferrer",
                );
              },
            },
            {
              label: t("labels.followUs"),
              icon: XBrandIcon,
              category: DEFAULT_CATEGORIES.links,
              predicate: true,
              keywords: ["twitter", "contact", "social", "community"],
              perform: () => {
                window.open(
                  "https://x.com/excalidraw",
                  "_blank",
                  "noopener noreferrer",
                );
              },
            },
            {
              label: t("labels.discordChat"),
              category: DEFAULT_CATEGORIES.links,
              predicate: true,
              icon: DiscordIcon,
              keywords: [
                "chat",
                "talk",
                "contact",
                "bugs",
                "requests",
                "report",
                "feedback",
                "suggestions",
                "social",
                "community",
              ],
              perform: () => {
                window.open(
                  "https://discord.gg/UexuTaE",
                  "_blank",
                  "noopener noreferrer",
                );
              },
            },
            {
              label: "YouTube",
              icon: youtubeIcon,
              category: DEFAULT_CATEGORIES.links,
              predicate: true,
              keywords: ["features", "tutorials", "howto", "help", "community"],
              perform: () => {
                window.open(
                  "https://youtube.com/@excalidraw",
                  "_blank",
                  "noopener noreferrer",
                );
              },
            },
            ...(isExcalidrawPlusSignedUser
              ? [
                  {
                    ...ExcalidrawPlusAppCommand,
                    label: "Sign in / Go to Excalidraw+",
                  },
                ]
              : [ExcalidrawPlusCommand, ExcalidrawPlusAppCommand]),

            {
              label: t("overwriteConfirm.action.excalidrawPlus.button"),
              category: DEFAULT_CATEGORIES.export,
              icon: exportToPlus,
              predicate: true,
              keywords: ["plus", "export", "save", "backup"],
              perform: () => {
                if (excalidrawAPI) {
                  exportToExcalidrawPlus(
                    excalidrawAPI.getSceneElements(),
                    excalidrawAPI.getAppState(),
                    excalidrawAPI.getFiles(),
                    excalidrawAPI.getName(),
                  );
                }
              },
            },
            {
              label: t("labels.installPWA"),
              category: DEFAULT_CATEGORIES.app,
              predicate: () => !!pwaEvent,
              perform: () => {
                if (pwaEvent) {
                  pwaEvent.prompt();
                  pwaEvent.userChoice.then(() => {
                    // event cannot be reused, but we'll hopefully
                    // grab new one as the event should be fired again
                    pwaEvent = null;
                  });
                }
              },
            },
          ]}
        />
        {isVisualDebuggerEnabled() && excalidrawAPI && (
          <DebugCanvas
            appState={excalidrawAPI.getAppState()}
            scale={window.devicePixelRatio}
            ref={debugCanvasRef}
          />
        )}
      </Excalidraw>
    </div>
  );
};

const ExcalidrawApp = () => {
  const isCloudExportWindow =
    window.location.pathname === "/excalidraw-plus-export";
  if (isCloudExportWindow) {
    return <ExcalidrawPlusIframeExport />;
  }

  return (
    <TopErrorBoundary>
      <Provider store={appJotaiStore}>
        <ExcalidrawAPIProvider>
          <ExcalidrawWrapper />
        </ExcalidrawAPIProvider>
      </Provider>
    </TopErrorBoundary>
  );
};

export default ExcalidrawApp;
