import { useRef, useState, type DragEvent } from 'react';
import { useI18n } from '../i18n/LanguageContext';
import { ACCEPT_ATTRIBUTE } from '../lib/format';
import { isNativeApp } from '../lib/platform';

interface Props {
  onFiles: (files: File[]) => void;
}

export default function DropZone({ onFiles }: Props) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  }

  return (
    <div
      className={`dropzone${dragging ? ' dropzone--active' : ''}`}
      onDragEnter={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <svg className="dropzone__icon" viewBox="0 0 48 48" aria-hidden="true">
        <rect x="6" y="10" width="36" height="28" rx="5" />
        <circle cx="17" cy="20" r="3.5" />
        <path d="m9 35 10-10 7 7 5-5 9 9" />
      </svg>
      <p className="dropzone__title">{isNativeApp() ? t.dropZone.titleApp : t.dropZone.title}</p>
      <p className="dropzone__hint">{t.dropZone.hint}</p>
      <button
        type="button"
        className="button button--secondary"
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.click();
        }}
      >
        {isNativeApp() ? t.dropZone.buttonApp : t.dropZone.button}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) onFiles(files);
          // Allow picking the same file again.
          e.target.value = '';
        }}
      />
    </div>
  );
}
