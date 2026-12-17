import { useRef, useState, type DragEvent } from 'react';
import { ACCEPT_ATTRIBUTE } from '../lib/format';

interface Props {
  onFiles: (files: File[]) => void;
  multiple: boolean;
}

export default function DropZone({ onFiles, multiple }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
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
      <p className="dropzone__title">
        {multiple ? 'Upuść zdjęcia tutaj' : 'Upuść zdjęcie tutaj'}
      </p>
      <p className="dropzone__hint">JPEG, PNG lub WebP</p>
      <button
        type="button"
        className="button button--secondary"
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.click();
        }}
      >
        {multiple ? 'Wybierz zdjęcia z dysku' : 'Wybierz zdjęcie z dysku'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        multiple={multiple}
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
