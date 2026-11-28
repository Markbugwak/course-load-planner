'use client';

import { useEffect, useRef } from 'react';
import { CloseIcon, SearchIcon } from './Icons';

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchField({ value, onChange }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);

  // "/" and Ctrl/Cmd+K focus search without interrupting another control.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      const isInteractive =
        target instanceof HTMLElement &&
        target.closest(
          [
            'input',
            'textarea',
            'select',
            'button',
            'a[href]',
            'summary',
            '[contenteditable]:not([contenteditable="false"])',
            '[role="textbox"]',
            '[role="combobox"]',
            '[role="listbox"]',
            '[role="menu"]',
            '[role="menuitem"]',
            '[role="option"]',
            '[role="button"]',
            '[role="switch"]',
            '[role="tab"]',
            '[tabindex]:not([tabindex="-1"])',
          ].join(', '),
        ) !== null;

      const slashShortcut = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;
      const searchShortcut = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.altKey;

      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        (!slashShortcut && !searchShortcut) ||
        isInteractive
      ) {
        return;
      }

      event.preventDefault();
      input.current?.focus();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const clear = () => {
    onChange('');
    input.current?.focus();
  };

  return (
    <label className="search">
      <SearchIcon className="search-icon" />

      <input
        ref={input}
        type="search"
        name="q"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.preventDefault();
            onChange('');
          }
        }}
        placeholder="Search code, title, room or day"
        aria-label="Search courses"
        aria-keyshortcuts="/ Control+k Meta+k"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
      />

      {value ? (
        <button type="button" className="search-clear" onClick={clear} aria-label="Clear search">
          <CloseIcon />
        </button>
      ) : (
        <kbd className="search-hint" aria-hidden="true">
          /
        </kbd>
      )}
    </label>
  );
}
