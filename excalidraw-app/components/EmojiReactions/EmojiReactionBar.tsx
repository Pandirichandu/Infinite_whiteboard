import React, { useEffect, useState, useRef } from "react";

import "./EmojiReactions.scss";

interface EmojiReactionBarProps {
  onReact: (emoji: string) => void;
}

const EMOJIS = ["🎉", "❤️", "🔥", "👍", "😮", "🤔"];

export const EmojiReactionBar = ({ onReact }: EmojiReactionBarProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const timerRef = useRef<number | null>(null);

  const resetTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 4000);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === "e" &&
        !["INPUT", "TEXTAREA"].includes(
          (event.target as HTMLElement).tagName,
        ) &&
        !(event.target as HTMLElement).isContentEditable
      ) {
        event.preventDefault();
        setIsOpen((prev) => {
          const next = !prev;
          if (next) {
            resetTimer();
          }
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSelectEmoji = (emoji: string) => {
    onReact(emoji);
    resetTimer();
  };

  return (
    <div
      className={`emoji-bar-container ${isOpen ? "open" : ""}`}
      onMouseEnter={() => {
        setIsOpen(true);
        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
        }
      }}
      onMouseLeave={resetTimer}
    >
      {!isOpen ? (
        <button
          className="emoji-bar-trigger"
          onClick={() => {
            setIsOpen(true);
            resetTimer();
          }}
          title="Send Reaction (Press E)"
        >
          😂
        </button>
      ) : (
        <div className="emoji-bar">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              className="emoji-bar__button"
              onClick={() => handleSelectEmoji(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
export default EmojiReactionBar;
