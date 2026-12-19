import type { Issue, Status } from '../types';

export type Lang = 'en' | 'pl';

export const LANGS: readonly Lang[] = ['en', 'pl'];
export const DEFAULT_LANG: Lang = 'en';

/** Plural forms keyed by Intl.PluralRules categories. `other` is the fallback. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Helpers that format numbers for the current language. */
export interface Fmt {
  bytes: (bytes: number) => string;
  number: (value: number) => string;
  /** "3 photos" / "3 zdjęcia". */
  count: (count: number, forms: PluralForms) => string;
}

export interface Messages {
  /** BCP 47 locale for Intl. */
  locale: string;
  langName: string;
  meta: { title: string; description: string };
  hero: { lead: string; privacy: string };
  /** `*App` variants are used in the Android app, where nothing can be dropped. */
  dropZone: { title: string; titleApp: string; hint: string; button: string; buttonApp: string };
  settings: {
    limitLabel: string;
    limitEmpty: string;
    limitInvalid: string;
    allowResize: string;
    compress: string;
    compressing: string;
    compressingProgress: (current: number, total: number) => string;
  };
  photos: PluralForms;
  list: {
    summary: (before: string, after: string, saved: string) => string;
    clear: string;
    exifNotice: string;
  };
  card: {
    status: Record<Status, string>;
    originalAlt: (name: string) => string;
    resultAlt: (name: string) => string;
    before: string;
    after: string;
    sizeTo: string;
    quality: (quality: number) => string;
    stale: string;
    download: string;
    saveToGallery: string;
    share: string;
    saved: string;
    saveError: string;
    shareError: string;
    remove: string;
    removeLabel: (name: string) => string;
  };
  issue: (issue: Issue, fmt: Fmt) => string;
  rejected: { one: string; many: string; hint: string; close: string };
  announce: {
    added: (photos: string) => string;
    removed: (name: string) => string;
    cleared: string;
    error: (name: string, message: string) => string;
    tooLarge: (name: string, message: string) => string;
    skipped: (name: string) => string;
    done: (name: string, before: string, after: string, quality: number) => string;
    finished: (succeeded: number, total: number) => string;
  };
  fileSuffix: string;
  languageSwitch: string;
}

const en: Messages = {
  locale: 'en-US',
  langName: 'English',
  meta: {
    title: 'SmallPick — shrink a photo to a target file size',
    description: 'Shrink a photo to a target file size. Everything happens in your browser, nothing is uploaded.',
  },
  hero: {
    lead: 'Shrink a photo to a target file size, losing as little quality as possible.',
    privacy: 'Photos are processed on your device and never uploaded anywhere',
  },
  dropZone: {
    title: 'Drop photos here',
    titleApp: 'Add photos',
    hint: 'JPEG, PNG or WebP',
    button: 'Choose photos from disk',
    buttonApp: 'Choose photos',
  },
  settings: {
    limitLabel: 'Maximum file size',
    limitEmpty: 'Enter a size limit in MB.',
    limitInvalid: 'The limit must be a number greater than zero, e.g. 10 or 2.5.',
    allowResize: 'Allow reducing dimensions',
    compress: 'Compress',
    compressing: 'Compressing…',
    compressingProgress: (current, total) => `Compressing ${current} of ${total}…`,
  },
  photos: { one: 'photo', other: 'photos' },
  list: {
    summary: (before, after, saved) => `Total ${before} → ${after}, saved ${saved}`,
    clear: 'Clear list',
    exifNotice: 'EXIF data (e.g. date and location) is not kept in the compressed file.',
  },
  card: {
    status: {
      ready: 'Ready to compress',
      processing: 'Compressing…',
      done: 'Compressed',
      skipped: 'Already within limit',
      'too-large': 'Does not fit',
      error: 'Error',
    },
    originalAlt: (name) => `Original: ${name}`,
    resultAlt: (name) => `Result: ${name}`,
    before: 'Before',
    after: 'After',
    sizeTo: ' to ',
    quality: (q) => `quality ${q}`,
    stale: 'Settings have changed — click “Compress” to recalculate.',
    download: 'Download',
    saveToGallery: 'Save to gallery',
    share: 'Share',
    saved: 'Saved to your gallery, in the SmallPick album.',
    saveError: 'Could not save the photo. Try again.',
    shareError: 'Could not share the photo. Try again.',
    remove: 'Remove',
    removeLabel: (name) => `Remove ${name}`,
  },
  issue: (issue, fmt) => {
    switch (issue.kind) {
      case 'decode':
        return 'Could not read the photo. The file may be damaged.';
      case 'dimensions':
        return 'The browser could not handle this photo — its dimensions are too large.';
      case 'unknown':
        return 'Something went wrong with this photo.';
      case 'too-large':
        return issue.resized
          ? `Even after reducing dimensions the file is ${fmt.bytes(issue.sizeAtMinQuality)} at the lowest quality. Raise the limit.`
          : `Even at the lowest quality the file is ${fmt.bytes(issue.sizeAtMinQuality)}. Turn on “Allow reducing dimensions” or raise the limit.`;
    }
  },
  rejected: {
    one: 'This file is not supported: ',
    many: 'These files are not supported: ',
    hint: 'Add JPEG, PNG or WebP photos.',
    close: 'Close message',
  },
  announce: {
    added: (photos) => `Added ${photos}.`,
    removed: (name) => `Removed ${name}.`,
    cleared: 'The photo list is empty.',
    error: (name, message) => `${name}: error. ${message}`,
    tooLarge: (name, message) => `${name}: does not fit the limit. ${message}`,
    skipped: (name) => `${name}: already within the limit, left unchanged.`,
    done: (name, before, after, quality) => `${name}: ${before} → ${after}, quality ${quality}.`,
    finished: (succeeded, total) => `Done. Compressed ${succeeded} of ${total} photos.`,
  },
  fileSuffix: '-compressed',
  languageSwitch: 'Language',
};

const pl: Messages = {
  locale: 'pl-PL',
  langName: 'Polski',
  meta: {
    title: 'SmallPick — zmniejsz zdjęcie do zadanego rozmiaru',
    description: 'Zmniejsz zdjęcie do zadanego rozmiaru pliku. Wszystko dzieje się w przeglądarce, nic nie jest wysyłane.',
  },
  hero: {
    lead: 'Zmniejsz zdjęcie do zadanego rozmiaru, tracąc jak najmniej jakości.',
    privacy: 'Zdjęcia są przetwarzane na Twoim urządzeniu i nigdzie nie są wysyłane',
  },
  dropZone: {
    title: 'Upuść zdjęcia tutaj',
    titleApp: 'Dodaj zdjęcia',
    hint: 'JPEG, PNG lub WebP',
    button: 'Wybierz zdjęcia z dysku',
    buttonApp: 'Wybierz zdjęcia',
  },
  settings: {
    limitLabel: 'Maksymalny rozmiar pliku',
    limitEmpty: 'Wpisz limit rozmiaru w MB.',
    limitInvalid: 'Limit musi być liczbą większą od zera, np. 10 albo 2,5.',
    allowResize: 'Pozwól zmniejszyć wymiary',
    compress: 'Zmniejsz',
    compressing: 'Zmniejszam…',
    compressingProgress: (current, total) => `Zmniejszam ${current} z ${total}…`,
  },
  photos: { one: 'zdjęcie', few: 'zdjęcia', many: 'zdjęć', other: 'zdjęcia' },
  list: {
    summary: (before, after, saved) => `Razem ${before} → ${after}, oszczędność ${saved}`,
    clear: 'Wyczyść listę',
    exifNotice: 'Dane EXIF (np. data i lokalizacja) nie są zachowywane w zmniejszonym pliku.',
  },
  card: {
    status: {
      ready: 'Gotowe do zmniejszenia',
      processing: 'Zmniejszam…',
      done: 'Zmniejszone',
      skipped: 'Mieści się w limicie',
      'too-large': 'Nie mieści się',
      error: 'Błąd',
    },
    originalAlt: (name) => `Oryginał: ${name}`,
    resultAlt: (name) => `Wynik: ${name}`,
    before: 'Przed',
    after: 'Po',
    sizeTo: ' do ',
    quality: (q) => `jakość ${q}`,
    stale: 'Ustawienia się zmieniły — kliknij „Zmniejsz”, aby przeliczyć.',
    download: 'Pobierz',
    saveToGallery: 'Zapisz w galerii',
    share: 'Udostępnij',
    saved: 'Zapisano w galerii, w albumie SmallPick.',
    saveError: 'Nie udało się zapisać zdjęcia. Spróbuj ponownie.',
    shareError: 'Nie udało się udostępnić zdjęcia. Spróbuj ponownie.',
    remove: 'Usuń',
    removeLabel: (name) => `Usuń ${name}`,
  },
  issue: (issue, fmt) => {
    switch (issue.kind) {
      case 'decode':
        return 'Nie udało się odczytać zdjęcia. Plik może być uszkodzony.';
      case 'dimensions':
        return 'Przeglądarka nie poradziła sobie z tym zdjęciem — ma za duże wymiary.';
      case 'unknown':
        return 'Coś poszło nie tak przy tym zdjęciu.';
      case 'too-large':
        return issue.resized
          ? `Nawet po zmniejszeniu wymiarów plik ma ${fmt.bytes(issue.sizeAtMinQuality)} przy najniższej jakości. Podnieś limit.`
          : `Nawet przy najniższej jakości plik ma ${fmt.bytes(issue.sizeAtMinQuality)}. Włącz „Pozwól zmniejszyć wymiary” albo podnieś limit.`;
    }
  },
  rejected: {
    one: 'Ten plik nie jest obsługiwany: ',
    many: 'Te pliki nie są obsługiwane: ',
    hint: 'Dodaj zdjęcia JPEG, PNG lub WebP.',
    close: 'Zamknij komunikat',
  },
  announce: {
    added: (photos) => `Dodano ${photos}.`,
    removed: (name) => `Usunięto ${name}.`,
    cleared: 'Lista zdjęć jest pusta.',
    error: (name, message) => `${name}: błąd. ${message}`,
    tooLarge: (name, message) => `${name}: nie mieści się w limicie. ${message}`,
    skipped: (name) => `${name}: mieści się w limicie, zostaje bez zmian.`,
    done: (name, before, after, quality) => `${name}: ${before} → ${after}, jakość ${quality}.`,
    finished: (succeeded, total) => `Gotowe. Zmniejszono ${succeeded} z ${total} zdjęć.`,
  },
  fileSuffix: '-zmniejszone',
  languageSwitch: 'Język',
};

export const MESSAGES: Record<Lang, Messages> = { en, pl };

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value);
}

/**
 * Picks the app language from the phone's language (`navigator.language`,
 * e.g. `pl-PL`): Polish for Polish, English for anything else.
 */
export function detectLang(deviceLanguage: string | undefined): Lang {
  return deviceLanguage?.toLowerCase().split('-')[0] === 'pl' ? 'pl' : DEFAULT_LANG;
}
