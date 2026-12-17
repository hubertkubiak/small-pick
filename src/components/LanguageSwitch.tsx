import { useI18n } from '../i18n/LanguageContext';
import { LANGS, MESSAGES } from '../i18n/messages';

export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();

  return (
    <div className="lang-switch" role="group" aria-label={t.languageSwitch}>
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          className="lang-switch__option"
          aria-pressed={code === lang}
          lang={code}
          title={MESSAGES[code].langName}
          onClick={() => setLang(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
