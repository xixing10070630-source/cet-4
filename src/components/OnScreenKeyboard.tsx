import React from 'react';
import { Delete, Lightbulb, Volume2, CornerDownLeft } from 'lucide-react';

interface OnScreenKeyboardProps {
  onChar: (ch: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  onHint?: () => void;
  onSpeak?: () => void;
  canHint?: boolean;
  canSpeak?: boolean;
  isSolved?: boolean;
}

const KEY_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export const OnScreenKeyboard: React.FC<OnScreenKeyboardProps> = ({
  onChar,
  onBackspace,
  onSubmit,
  onHint,
  onSpeak,
  canHint = false,
  canSpeak = false,
  isSolved = false,
}) => {
  return (
    <div className="osk-wrapper" aria-label="字母键盘">
      {KEY_ROWS.map((row, rIdx) => (
        <div key={rIdx} className="osk-row">
          {row.map((letter) => (
            <button
              key={letter}
              type="button"
              className="osk-key"
              disabled={isSolved}
              onClick={() => onChar(letter)}
              aria-label={`输入字母 ${letter}`}
            >
              {letter}
            </button>
          ))}
          {rIdx === 2 && (
            <button
              type="button"
              className="osk-key osk-key-action"
              disabled={isSolved}
              onClick={onBackspace}
              aria-label="退格"
            >
              <Delete size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      ))}

      <div className="osk-bottom-row">
        {onSpeak && (
          <button
            type="button"
            className="osk-fn-btn"
            onClick={onSpeak}
            disabled={!canSpeak}
            title={canSpeak ? '朗读发音' : '当前浏览器不支持离线语音'}
          >
            <Volume2 size={16} aria-hidden="true" />
            <span>发音</span>
          </button>
        )}

        {onHint && (
          <button
            type="button"
            className="osk-fn-btn osk-fn-hint"
            onClick={onHint}
            disabled={!canHint || isSolved}
          >
            <Lightbulb size={16} aria-hidden="true" />
            <span>提示 +1</span>
          </button>
        )}

        <button
          type="button"
          className="osk-submit-btn"
          onClick={onSubmit}
        >
          <CornerDownLeft size={16} aria-hidden="true" />
          <span>{isSolved ? '下一词 (Enter)' : '提交 (Enter)'}</span>
        </button>
      </div>
    </div>
  );
};
