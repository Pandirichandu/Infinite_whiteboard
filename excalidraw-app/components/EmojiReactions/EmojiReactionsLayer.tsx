import React from "react";

import "./EmojiReactions.scss";

export interface EmojiReaction {
  id: string;
  emoji: string;
  x: number; // percentage (0 to 100) or pixel coordinates
  y: number; // percentage or pixel coordinates
  username: string;
  color: string;
  isPixel?: boolean; // true if coordinates are pixel values rather than %
}

interface EmojiReactionsLayerProps {
  reactions: EmojiReaction[];
}

export const EmojiReactionsLayer = ({
  reactions,
}: EmojiReactionsLayerProps) => {
  return (
    <div className="emoji-reactions-overlay">
      {reactions.map((reaction) => (
        <div
          key={reaction.id}
          className="emoji-reaction"
          style={
            {
              left: reaction.isPixel ? `${reaction.x}px` : `${reaction.x}%`,
              top: reaction.isPixel ? `${reaction.y}px` : `${reaction.y}%`,
              "--cursor-color": reaction.color,
            } as React.CSSProperties
          }
        >
          <span className="emoji-reaction__emoji">{reaction.emoji}</span>
          <span className="emoji-reaction__label">{reaction.username}</span>
        </div>
      ))}
    </div>
  );
};
export default EmojiReactionsLayer;
