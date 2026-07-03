import React, { useRef, useState, useEffect } from "react";
import clsx from "clsx";

import "./FloatingToolbar.scss";

interface FloatingToolbarProps {
  children: React.ReactNode;
  isMobile?: boolean;
}

export const FloatingToolbar = ({
  children,
  isMobile,
}: FloatingToolbarProps) => {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Load persisted position on mount
  useEffect(() => {
    if (isMobile) {
      return;
    }
    try {
      const saved = localStorage.getItem("excalidraw-toolbar-pos");
      if (saved) {
        setPosition(JSON.parse(saved));
      }
    } catch (e) {
      console.error(e);
    }
  }, [isMobile]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isMobile) {
      return;
    }
    // Only drag with left click
    if (e.button !== 0) {
      return;
    }
    setIsDragging(true);
    dragStart.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    e.preventDefault();
  };

  useEffect(() => {
    if (!isDragging) {
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      let newX = e.clientX - dragStart.current.x;
      let newY = e.clientY - dragStart.current.y;

      // Clamp within viewport
      if (toolbarRef.current) {
        const rect = toolbarRef.current.getBoundingClientRect();
        const padding = 20;

        // Calculate bounds relative to location center (50%)
        const minX = -window.innerWidth / 2 + rect.width / 2 + padding;
        const maxX = window.innerWidth / 2 - rect.width / 2 - padding;
        const minY = 0;
        const maxY = window.innerHeight - rect.height - padding;

        newX = Math.max(minX, Math.min(maxX, newX));
        newY = Math.max(minY, Math.min(maxY, newY));
      }

      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      try {
        localStorage.setItem(
          "excalidraw-toolbar-pos",
          JSON.stringify(position),
        );
      } catch (e) {
        console.error(e);
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, position]);

  return (
    <div
      ref={toolbarRef}
      className={clsx("floating-toolbar", {
        "is-dragging": isDragging,
        "is-mobile": isMobile,
      })}
      style={
        isMobile
          ? {}
          : {
              transform: `translate(calc(-50% + ${position.x}px), ${position.y}px)`,
            }
      }
    >
      {!isMobile && (
        <div
          className="floating-toolbar__drag-handle"
          onMouseDown={handleMouseDown}
        >
          <svg width="12" height="20" viewBox="0 0 12 20" fill="currentColor">
            <circle cx="3" cy="3" r="1.5" />
            <circle cx="3" cy="9" r="1.5" />
            <circle cx="3" cy="15" r="1.5" />
            <circle cx="9" cy="3" r="1.5" />
            <circle cx="9" cy="9" r="1.5" />
            <circle cx="9" cy="15" r="1.5" />
          </svg>
        </div>
      )}
      <div className="floating-toolbar__content">{children}</div>
    </div>
  );
};
