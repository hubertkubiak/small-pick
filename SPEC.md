# Spec: kompresor zdjęć do zadanego rozmiaru

## 1. Cel

Aplikacja w przeglądarce, która zmniejsza rozmiar pliku zdjęcia do limitu podanego przez użytkownika, tracąc jak najmniej jakości.

Przykład: zdjęcie ma 15 MB, użytkownik ustawia 10 MB i dostaje plik o rozmiarze najwyżej 10 MB, w najwyższej jakości, która mieści się w limicie.

Zdjęcia nigdy nie opuszczają urządzenia. Nie ma backendu, kont, analityki ani żadnych zapytań sieciowych ze zdjęciami.

## 2. Stack

- Vite + React + TypeScript (strict)
- Zwykły CSS lub CSS Modules, bez biblioteki UI
- Vitest do testów jednostkowych
- Kompresja przez Canvas API przeglądarki, bez zewnętrznych bibliotek
- Stan w `useReducer`, bez Reduksa i routera

## 3. Zakres

### W wersji 1

- Dodawanie jednego lub wielu zdjęć: przeciągnięcie albo wybór z dysku
- Wejście: JPEG, PNG, WebP
- Wyjście: zawsze JPEG
- Jeden limit rozmiaru w MB, wspólny dla wszystkich zdjęć
- Opcja „Pozwól zmniejszyć wymiary”, domyślnie wyłączona
- Porównanie przed i po: podgląd, rozmiar, wymiary, użyta jakość
- Pobieranie każdego zdjęcia osobno

### Poza wersją 1

- Pobieranie wszystkiego jako ZIP
- Zachowanie danych EXIF
- Obsługa HEIC
- Wyjście w WebP lub AVIF
- Kadrowanie, obracanie, filtry
- Web Worker

## 4. Przebieg

1. Użytkownik dodaje zdjęcia. Każde pojawia się na liście z miniaturą, nazwą i rozmiarem.
2. Wpisuje limit, np. `10` MB. Wartość startowa: 10.
3. Klika „Zmniejsz”.
4. Zdjęcia są przetwarzane po kolei, nigdy równolegle (pamięć).
5. Przy każdym widać wynik, np. „15,0 MB → 9,7 MB, jakość 93”, i przycisk „Pobierz”.
6. Po zmianie limitu lub opcji dotychczasowe wyniki są oznaczane jako nieaktualne, a przycisk „Zmniejsz” pozwala przeliczyć je ponownie, zawsze od oryginału.

## 5. Algorytm

### Zasady

- 1 MB = 1 000 000 bajtów. Plik zmieści się wtedy w limicie także tam, gdzie megabajt liczony jest jako 1 048 576 bajtów.
- Limit jest twardy: wynik nigdy go nie przekracza.
- Jakość to liczba całkowita od 50 do 100, przekazywana do `canvas.toBlob` jako `quality / 100`.
- Zawsze kodujemy z oryginału, nigdy z wcześniej skompresowanej wersji.

### Kroki

1. Jeśli oryginał już mieści się w limicie, nie koduj go ponownie. Status `skipped`, do pobrania oryginalny plik.
2. Zdekoduj plik przez `createImageBitmap(file, { imageOrientation: 'from-image' })`, żeby zdjęcia z telefonu nie wyszły obrócone.
3. Narysuj obraz na canvasie w oryginalnych wymiarach. Najpierw wypełnij tło na biało, bo JPEG nie obsługuje przezroczystości.
4. Wyszukiwaniem binarnym znajdź najwyższą jakość z zakresu 50–100, przy której plik mieści się w limicie. Wystarcza około 6 prób.
5. Zapamiętuj najlepszy dotąd blob mieszczący się w limicie i zwróć go na końcu bez ponownego kodowania.
6. Jeśli nawet jakość 50 przekracza limit:
   - opcja zmniejszania wymiarów wyłączona: status `too-large` i podpowiedź, żeby ją włączyć lub podnieść limit;
   - opcja włączona: przeskaluj obraz i powtórz krok 4.

### Skalowanie

- Nowa skala = obecna skala × `sqrt(limit / rozmiarPrzyJakości50) × 0.95`
- Proporcje zachowane, wymiary zaokrąglone do pełnych pikseli, minimum 1 px
- Najwyżej 5 prób, potem status `too-large`

### Sygnatura

Wyszukiwanie ma być czystą funkcją, niezależną od Canvasa, żeby dało się je testować bez przeglądarki:

```ts
type Encode = (quality: number) => Promise<Blob>;

interface SearchResult {
  best: { blob: Blob; quality: number } | null; // null = nic się nie mieści
  sizeAtMinQuality: number | null;              // ustawione, gdy best === null
}

function findBestQuality(
  encode: Encode,
  targetBytes: number,
  minQuality?: number, // domyślnie 50
  maxQuality?: number, // domyślnie 100
): Promise<SearchResult>;
```

## 6. Model danych

```ts
type Status = 'ready' | 'processing' | 'done' | 'skipped' | 'too-large' | 'error';

interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
  status: Status;
  stale: boolean; // limit lub opcja zmieniły się po przetworzeniu
  result?: {
    blob: Blob;
    url: string;
    quality: number | null; // null dla 'skipped'
    width: number;
    height: number;
  };
  errorMessage?: string;
}
```

## 7. Struktura

```
src/
  App.tsx
  photosReducer.ts
  components/
    DropZone.tsx
    SettingsBar.tsx
    PhotoList.tsx
    PhotoCard.tsx
  lib/
    findBestQuality.ts
    compressImage.ts
    format.ts
  types.ts
```

## 8. Interfejs

- Język polski, liczby z przecinkiem (`Intl.NumberFormat('pl-PL')`)
- Jeden ekran: strefa dodawania, pasek ustawień, lista zdjęć
- Działa od szerokości 360 px
- Strefa dodawania dostępna z klawiatury, pola mają etykiety, zmiany statusu ogłasza `aria-live`
- Stała informacja: „Zdjęcia są przetwarzane na Twoim urządzeniu i nigdzie nie są wysyłane”
- Informacja przy wynikach: „Dane EXIF (np. data i lokalizacja) nie są zachowywane w zmniejszonym pliku”
- Nazwa pobieranego pliku: `wakacje.png` → `wakacje-zmniejszone.jpg`; dla `skipped` nazwa oryginalna

## 9. Przypadki brzegowe

| Sytuacja | Zachowanie |
|---|---|
| Limit pusty, zero, ujemny lub niebędący liczbą | Komunikat przy polu, przycisk „Zmniejsz” nieaktywny |
| Limit wpisany z przecinkiem, np. `2,5` | Działa tak samo jak `2.5` |
| Nieobsługiwany typ pliku, np. HEIC | Komunikat z nazwą pliku, pozostałe zdjęcia dodają się normalnie |
| Uszkodzony plik | Status `error`, kolejka idzie dalej |
| `toBlob` zwraca `null` (np. za duży obraz dla przeglądarki) | Status `error` z komunikatem, że zdjęcie ma za duże wymiary |
| Wynik wyraźnie mniejszy niż limit | Poprawne: rozmiar zmienia się skokowo między poziomami jakości |
| Usunięcie zdjęcia w trakcie przetwarzania | Wynik jest ignorowany |

Pamięć: zwalniaj `ImageBitmap` przez `close()`, a adresy podglądów przez `URL.revokeObjectURL()` po usunięciu zdjęcia lub zastąpieniu wyniku.

## 10. Testy

Jednostkowe (Vitest), z podstawioną funkcją `encode`:

- `findBestQuality` zwraca najwyższą jakość mieszczącą się w limicie
- zwraca jakość 100, gdy mieści się wszystko
- zwraca `best: null` i `sizeAtMinQuality`, gdy nie mieści się nic
- przyjmuje plik o rozmiarze dokładnie równym limitowi
- wykonuje najwyżej 7 wywołań `encode`
- formatowanie rozmiaru, parsowanie limitu z przecinkiem, tworzenie nazwy pliku
- reducer: oznaczanie wyników jako nieaktualne po zmianie limitu

Ręcznie w Chrome, Firefoksie i Safari:

- duży JPEG z aparatu
- pionowe zdjęcie z telefonu (orientacja)
- PNG z przezroczystością
- 10 dużych zdjęć naraz

## 11. Kryteria akceptacji

- [ ] Zdjęcie 15 MB z limitem 10 MB daje plik JPEG o rozmiarze najwyżej 10 000 000 bajtów
- [ ] Przy wyłączonym zmniejszaniu wymiarów wynik ma te same wymiary co oryginał
- [ ] Zdjęcie mieszczące się w limicie zostaje bez zmian
- [ ] Błąd jednego zdjęcia nie zatrzymuje pozostałych
- [ ] Karta Network nie pokazuje żadnych zapytań ze zdjęciami
- [ ] `npm run build` i `npm test` przechodzą bez błędów

## 12. Kolejność prac

1. Projekt Vite, typy, `findBestQuality` z testami
2. `compressImage` dla jednego zdjęcia, bez skalowania
3. Interfejs dla jednego zdjęcia: dodanie, limit, wynik, pobranie
4. Wiele zdjęć i kolejka
5. Zmniejszanie wymiarów
6. Przypadki brzegowe, dostępność, wygląd mobilny
7. README z opisem działania i uruchomienia
