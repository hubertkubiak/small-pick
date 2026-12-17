<div align="center">

<img src="public/favicon.svg" width="88" height="88" alt="" />

# Squeezel

**Zmniejsz zdjęcie do zadanego rozmiaru pliku, tracąc jak najmniej jakości.**

Masz zdjęcie 15 MB, a formularz przyjmuje najwyżej 10 MB? Wpisz `10` i pobierz plik,<br />
który mieści się w limicie, w najwyższej jakości, jaka się w nim mieści.

[![Deploy](https://github.com/hubertkubiak/squeezel/actions/workflows/deploy.yml/badge.svg)](https://github.com/hubertkubiak/squeezel/actions/workflows/deploy.yml)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Kompresja bez bibliotek](https://img.shields.io/badge/kompresja-bez%20bibliotek-0f7b4f)

### [▶ Otwórz aplikację](https://hubertkubiak.github.io/squeezel/)

<img src="docs/screenshot.jpg" width="720" alt="Squeezel: dwa zdjęcia zmniejszone z 17,2 MB i 10,3 MB do niecałych 5 MB" />

</div>

---

## Spis treści

- [Funkcje](#funkcje)
- [Prywatność](#prywatność)
- [Jak to działa](#jak-to-działa)
- [Uruchomienie](#uruchomienie)
- [Wdrożenie na GitHub Pages](#wdrożenie-na-github-pages)
- [Struktura projektu](#struktura-projektu)
- [Testy](#testy)
- [Ograniczenia](#ograniczenia)

## Funkcje

| | |
|---|---|
| 🎯 **Twardy limit** | Wynik nigdy nie przekracza podanego rozmiaru. 1 MB = 1 000 000 bajtów, więc plik zmieści się także tam, gdzie megabajt liczony jest jako 1 048 576 bajtów. |
| 🔍 **Najwyższa możliwa jakość** | Wyszukiwanie binarne znajduje najwyższą jakość JPEG (50–100), przy której plik się mieści. Wystarcza 6 prób. |
| 📐 **Wymiary bez zmian** | Domyślnie zmienia się tylko jakość. Zmniejszanie wymiarów włączasz osobną opcją, gdy sama jakość nie wystarcza. |
| 🖼️ **Wiele zdjęć naraz** | Przeciągnij albo wybierz kilka plików. Są przetwarzane po kolei, żeby nie zapchać pamięci. |
| ⚖️ **Przed i po** | Podgląd, rozmiar, wymiary i użyta jakość, np. `15,0 MB → 9,7 MB, jakość 93`. |
| ✅ **Bez zbędnej pracy** | Zdjęcie, które już mieści się w limicie, zostaje bez zmian i pobierasz oryginał. |
| 🌐 **Dwa języki** | Angielski (domyślny) i polski. Przełącznik EN / PL w rogu strony, wybór zapamiętywany w przeglądarce. Liczby i nazwy pobieranych plików dopasowują się do języka. |
| 📱 **Telefon i komputer** | Działa od 360 px szerokości, ma tryb ciemny i obsługę z klawiatury. Zdjęcia z telefonu nie wychodzą obrócone. |

Wejście: **JPEG, PNG, WebP**. Wyjście: zawsze **JPEG**.

## Prywatność

> [!NOTE]
> Zdjęcia nigdy nie opuszczają urządzenia. Nie ma backendu, kont ani analityki.
> Całą kompresję wykonuje przeglądarka przez Canvas API. Możesz to sprawdzić w karcie *Network*: nie pojawia się tam żadne zapytanie ze zdjęciem.

> [!WARNING]
> Zmniejszony plik nie zawiera danych EXIF (np. daty wykonania i lokalizacji). Dla prywatności to zaleta, ale jeśli potrzebujesz tych danych, zachowaj oryginał.

## Jak to działa

```mermaid
flowchart TD
    A[Zdjęcie] --> B{Mieści się<br/>w limicie?}
    B -- tak --> S[✅ Oryginał bez zmian]
    B -- nie --> C[Dekodowanie<br/>z orientacją EXIF]
    C --> D[Rysowanie na canvasie<br/>na białym tle]
    D --> E[Wyszukiwanie binarne<br/>jakości 50–100]
    E --> F{Coś się<br/>zmieściło?}
    F -- tak --> G[✅ JPEG w najwyższej<br/>pasującej jakości]
    F -- nie --> H{Zmniejszanie<br/>wymiarów włączone?}
    H -- nie --> X[⚠️ Nie mieści się:<br/>podpowiedź dla użytkownika]
    H -- tak --> I{Mniej niż<br/>5 prób?}
    I -- tak --> J[Nowa skala] --> D
    I -- nie --> X
```

1. **Pomijanie.** Jeśli oryginał już mieści się w limicie, nie jest kodowany ponownie.
2. **Dekodowanie.** `createImageBitmap(file, { imageOrientation: 'from-image' })` uwzględnia orientację z EXIF, więc pionowe zdjęcia z telefonu zostają pionowe.
3. **Białe tło.** JPEG nie ma przezroczystości, więc przed narysowaniem obrazu canvas jest wypełniany na biało. Bez tego przezroczyste fragmenty PNG zrobiłyby się czarne.
4. **Wyszukiwanie jakości.** `findBestQuality` szuka binarnie najwyższej całkowitej jakości z zakresu 50–100, przy której `canvas.toBlob` daje plik nie większy niż limit. Najlepszy dotąd pasujący blob jest zapamiętywany, więc zwycięzca nie jest kodowany drugi raz.
5. **Skalowanie (opcjonalne).** Gdy nawet jakość 50 jest za duża, obraz jest zmniejszany:

   ```
   nowa skala = obecna skala × √(limit / rozmiar przy jakości 50) × 0,95
   ```

   Rozmiar pliku rośnie mniej więcej z liczbą pikseli, stąd pierwiastek. Mnożnik 0,95 to zapas bezpieczeństwa. Proporcje są zachowane, najwyżej 5 prób.

Każde przeliczenie zaczyna się od oryginału, nigdy od wcześniej skompresowanej wersji. Po zmianie limitu lub opcji wyniki są oznaczane jako nieaktualne, a przycisk **Zmniejsz** przelicza je ponownie.

> [!TIP]
> Wynik bywa wyraźnie mniejszy niż limit. To normalne: rozmiar JPEG zmienia się skokowo między kolejnymi poziomami jakości.

## Uruchomienie

Wymagany [Node.js](https://nodejs.org/) w wersji LTS.

```bash
git clone https://github.com/hubertkubiak/squeezel.git
cd squeezel
npm install
npm run dev
```

Aplikacja wystartuje pod adresem wypisanym przez Vite, zwykle <http://localhost:5173>.

| Skrypt | Co robi |
|---|---|
| `npm run dev` | serwer deweloperski z odświeżaniem na żywo |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run test:watch` | testy w trybie obserwowania zmian |
| `npm run build` | sprawdzenie typów i build produkcyjny do `dist/` |
| `npm run preview` | podgląd builda produkcyjnego |

## Wdrożenie na GitHub Pages

Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) przy każdym pushu na `main` instaluje zależności, uruchamia testy, buduje aplikację i publikuje `dist/` na GitHub Pages.

Jednorazowo w repozytorium: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Vite używa względnej ścieżki bazowej (`base: './'`), więc ten sam build działa pod `https://<użytkownik>.github.io/squeezel/`, pod własną domeną i na każdym innym hostingu plików statycznych.

## Struktura projektu

```
src/
├── App.tsx                 # ekran, kolejka przetwarzania, komunikaty aria-live
├── photosReducer.ts        # stan aplikacji (useReducer)
├── types.ts                # PhotoItem, Status, Issue, Settings
├── i18n/
│   ├── messages.ts         # teksty EN i PL (typowane, bez bibliotek)
│   └── LanguageContext.tsx # wybór języka, formatowanie liczb
├── components/
│   ├── LanguageSwitch.tsx  # przełącznik EN / PL
│   ├── DropZone.tsx        # przeciąganie i wybór plików
│   ├── SettingsBar.tsx     # limit, opcja zmniejszania wymiarów, przycisk „Zmniejsz”
│   ├── PhotoList.tsx       # lista i podsumowanie
│   └── PhotoCard.tsx       # przed/po, wynik, pobieranie
└── lib/
    ├── findBestQuality.ts  # czyste wyszukiwanie binarne jakości
    ├── compressImage.ts    # Canvas: dekodowanie, rysowanie, skalowanie
    └── format.ts           # rozmiary, parsowanie limitu, nazwy plików
```

Stack: **Vite + React + TypeScript (strict)**, zwykły CSS, Vitest. Kompresja korzysta wyłącznie z Canvas API przeglądarki, bez zewnętrznych bibliotek.

## Testy

```bash
npm test
```

`findBestQuality` jest czystą funkcją, która przyjmuje funkcję `encode`, więc testy podstawiają sztuczny enkoder i działają bez przeglądarki. Testy sprawdzają między innymi, że:

- zwracana jest najwyższa jakość mieszcząca się w limicie, a 100, gdy mieści się wszystko;
- gdy nic się nie mieści, wynik to `best: null` wraz z rozmiarem przy jakości 50;
- plik równy limitowi jest akceptowany;
- `encode` jest wywoływane najwyżej 7 razy;
- limit `2,5` działa tak samo jak `2.5`, a `holiday.png` zamienia się w `holiday-compressed.jpg` (po polsku `wakacje-zmniejszone.jpg`);
- rozmiary i liczba zdjęć są formatowane zgodnie z językiem, łącznie z polskimi formami liczby mnogiej;
- zmiana limitu lub opcji oznacza wyniki jako nieaktualne, a wynik usuniętego zdjęcia jest ignorowany.

## Ograniczenia

Poza zakresem wersji 1:

- pobieranie wszystkiego jako ZIP,
- zachowanie danych EXIF,
- obsługa HEIC (zdjęcia z iPhone'a w tym formacie trzeba najpierw wyeksportować jako JPEG),
- wyjście w WebP lub AVIF,
- kadrowanie, obracanie i filtry,
- przetwarzanie w Web Workerze.

Bardzo duże obrazy mogą przekroczyć limit rozmiaru canvasa w przeglądarce. Aplikacja pokazuje wtedy komunikat przy danym zdjęciu i przetwarza pozostałe.
