import { useI18n } from '../i18n/LanguageContext';
import { limitError } from '../lib/format';
import type { Settings } from '../types';

interface Props {
  settings: Settings;
  onLimitChange: (input: string) => void;
  onAllowResizeChange: (value: boolean) => void;
  onCompress: () => void;
  canCompress: boolean;
  /** Set while the queue runs. */
  progress: { current: number; total: number } | null;
}

export default function SettingsBar({
  settings,
  onLimitChange,
  onAllowResizeChange,
  onCompress,
  canCompress,
  progress,
}: Props) {
  const { t } = useI18n();
  const errorCode = limitError(settings.limitInput);
  const error = errorCode && (errorCode === 'empty' ? t.settings.limitEmpty : t.settings.limitInvalid);
  const busy = progress !== null;

  return (
    <form
      className="settings"
      onSubmit={(e) => {
        e.preventDefault();
        if (!error && canCompress && !busy) onCompress();
      }}
    >
      <div className="settings__field">
        <label htmlFor="limit" className="settings__label">
          {t.settings.limitLabel}
        </label>
        <div className={`limit-input${error ? ' limit-input--invalid' : ''}`}>
          <input
            id="limit"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={settings.limitInput}
            onChange={(e) => onLimitChange(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'limit-error' : undefined}
          />
          <span className="limit-input__unit" aria-hidden="true">
            MB
          </span>
        </div>
        {error && (
          <p id="limit-error" className="settings__error">
            {error}
          </p>
        )}
      </div>

      <label className="toggle">
        <input
          type="checkbox"
          checked={settings.allowResize}
          onChange={(e) => onAllowResizeChange(e.target.checked)}
        />
        <span className="toggle__track" aria-hidden="true" />
        <span>{t.settings.allowResize}</span>
      </label>

      <button type="submit" className="button button--primary" disabled={Boolean(error) || !canCompress || busy}>
        {progress ? (
          <>
            <span className="spinner" aria-hidden="true" />
            {progress.total > 1
              ? t.settings.compressingProgress(progress.current, progress.total)
              : t.settings.compressing}
          </>
        ) : (
          t.settings.compress
        )}
      </button>
    </form>
  );
}
