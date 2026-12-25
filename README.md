# Cisza radiowa

Strategia czasu rzeczywistego o globalnej wojnie jądrowej na wektorowym globusie 3D. Zasady wzorowane na DEFCON (Introversion, 2006), okręty domyślnie 5× wolniejsze.

Uruchomienie: otwórz `index.html` w przeglądarce (Three.js i czcionki ładują się z sieci).

- `sym.js`: symulacja, bez grafiki. Liczby jednostek, zasięgi, szanse trafień i czasy alarmów są na górze pliku.
- `gra.js`: widok i sterowanie. `styl.css`, `index.html`: interfejs.
- `mapa.js`: wygenerowane przez `tools/mapa.py` ze współrzędnych Natural Earth.
- `tools/przegladarka.js`: steruje osobnym Chrome i robi zrzuty według scenariuszy z `tools/scenariusze` (menu, wojna, telefon, sterowanie).
- `tools/test.js`: całe partie komputer kontra komputer, `node tools/test.js [nr]`.

## Interfejs

- `zamiar()` w `gra.js` mówi, co zrobi kliknięcie w dane miejsce. Korzysta z tego i podpowiedź pod kursorem, i samo kliknięcie, więc nie mogą się rozjechać.
- `wstaw()` odświeża panele bez wymiany przycisków. Nie zastępuj tego przez `innerHTML`: panel odświeża się 5 razy na sekundę i kliknięcia zaczną ginąć.
- Rozkazy trafiają do `historia`, stąd cofanie.
- Liczniki rakiet na ekran końcowy siedzą w `W.stat`; starsze zapisy ich nie mają i też działają.
- Wybuch jądrowy to biała kula (`rysujKule()`) o promieniu `WYBUCH` z `sym.js`. Ten sam promień rozstrzyga, co zostało trafione, więc zmieniaj go tylko tam. Starty i trafienia zwykłą bronią rysuje `efekt()`. Czas liczy się w sekundach rzeczywistych, więc przy 20× wygląda tak samo jak przy 1×. Przy `prefers-reduced-motion` kula nie rośnie, tylko się rozjaśnia.
- Lądy w grze są ciemne, a stronę widać po kolorze miast i znaków. Kolory mocarstw włącza `przelaczLady()` (menu gry albo K), wybór zostaje w `localStorage`.
- Ekran końcowy: `przyczyna()` składa zdania z liczb tej partii, `wykres()` rysuje SVG. Dane zbiera `kronika()` w `sym.js` (`W.hist`, `W.ciosy`, `W.licz`, razem kilka KB). Zapis bez nich wczytuje się, a wykres zaczyna się od chwili wczytania.
- Kolory stron (`KOLORY`) i siła barwy lądu (`TON`) są policzone tak, żeby strony dało się odróżnić także przy zaburzeniach widzenia barw. Przy zmianie jednego sprawdź wszystkie pary.
- `naMapie()` przesuwa znak okrętu na wodę w wąskich miejscach. Pozycja w symulacji zostaje.
- `zadania()` układa podpowiedzi na dany alarm ze stanu gry; zadanie znika, gdy jest zrobione.
- Zasięg samolotów podaje tylko `zasiegLotu()` w `sym.js` (osobno myśliwiec, głowica na ląd, bombowiec na okręt). Korzystają z niej koła, podpowiedzi, zadania i rozkazy, zarówno gracza, jak i komputera.
- Dziennik na mapie pokazuje tylko wpisy z `waz` (moje straty, moje zatopienia, pierwszy start rakiet każdej strony) i chowa je po 20 s. Reszta jest po kliknięciu „Dziennik”.
- `dwuklik()` pilnuje, żeby drugie kliknięcie nie trafiło w przycisk, który dopiero pojawił się pod kursorem. `razem()` i `postawione()` łączą skutki jednego gestu w jedno cofnięcie.
- `tools/scenariusze/bledy.js` sprawdza te zachowania prawdziwymi zdarzeniami; każdy wiersz ma się zaczynać od „dobrze”.
- Powtórka (`film` w `gra.js`) odtwarza `W.tasma` z `sym.js`: starty, koniec każdego lotu, zabitych i zniszczone instalacje od alarmu 1, ok. 17 KB przy 5 przeciwnikach. Obraz zależy tylko od `film.s`, więc przewijanie działa w obie strony. Zapis wczytany po alarmie 1 bez taśmy nie ma przycisku. Sprawdza ją `tools/scenariusze/powtorka.js`.
- Silosy (`silo`) tylko strzelają. Nieba bronią osobne wyrzutnie: antyrakietowa (`abm`, rakiety, a przy okazji samoloty) i przeciwlotnicza (`sam`, tylko samoloty). Szanse trafienia są w tabeli `SZANSA`, liczba sztuk w `ZESTAW`. Zapis sprzed tego podziału dostaje wyrzutnie w `wczytaj()`.
- Bazy i lotniskowce mają po dwie głowice na bombowiec. Patrol konwencjonalny zabiera wolną głowicę, ale strzela do okrętów zwykłą bronią. Patrol nuklearny odpala głowice najpierw do okrętów (`WAGA`).
- Misje samolotów to tabela `MISJE` w `sym.js` (atak i patrol nuklearny, patrol konwencjonalny, patrol myśliwców, zwiad). Rozkaz bez misji, np. od komputera, działa jak dawniej. `doStartu()` trzyma bombowce z głowicą w bazie, żeby doleciały na alarm 1. Sprawdza to `node tools/loty.js`.
- Przeciąganie rozkazów (`chwyt()`, `zacznijCelowac()`, `skonczCelowac()`) korzysta z tego samego `zamiar()` i podglądu `najedz()` co kliknięcie. Sprawdzają je `tools/scenariusze/przeciaganie.js` i `przeciaganie2.js`, gesty palcem i układ telefonu `dotyk.js`, a salwy `salwa.js`.
- `dolot()` i `przepadna()` w `sym.js` przewidują chwilę uderzenia (z przeładowaniem, kolejką i dolotem bombowca) i cele, które wypadną z zasięgu podczas rejsu. Korzystają z nich ostrzeżenia w podpowiedzi, panelu i zadaniach. Strzału nie zabraniają.
- Poziomy komputera to tabela `POZIOMY` w `sym.js`. Różnią się tylko tempem i jakością decyzji: jak często komputer decyduje, kiedy zaczyna, jak starannie wybiera cele i czy zgrywa uderzenia w czasie. `mysl()` wydaje rozkazy tymi samymi funkcjami co gracz, a o ukrytych jednostkach wie tylko z `znany` i `widzi()`. Poziom siedzi w `W.poziom`; zapis bez niego wczytuje się jako normalny. Zmiany poziomów mierz na dwa sposoby: `tools/poziomy.js` (komputer z komputerem) i `tools/strategie.js` (skrypt grający jak człowiek). Zdarzało się, że zmiana wzmacniała komputer przeciw komputerowi, a dla gracza robiła go łatwiejszym, więc sam pierwszy pomiar myli.
- Skończona wojna leży w `sessionStorage` (`KLUCZ_WYN`) do wyjścia do menu, żeby odświeżenie strony nie zgubiło wyniku.
- `tools/scenariusze/koncowka.js` sprawdza końcówkę wojny: spóźnione strzały, okręty poza zasięgiem, znak „mało głowic”, wynik po odświeżeniu, komunikat na telefonie.
- Pola tylko do odczytu, dodane w `sym.js` dla interfejsu: `f.ruszyla`, `w.o` (ofiary wybuchu), `wid` w zdarzeniach. Nie wpływają na przebieg partii.

## Prawa

Kod i ikony powstały od zera. W projekcie nie ma kodu, grafiki, dźwięków ani danych z gry DEFCON; jej licencja źródeł zabrania wydawania samodzielnych przeróbek, innych platform i wersji nieangielskich bez zgody Introversion. Nie wklejaj tu niczego z ich repozytorium. Mapa: Natural Earth, domena publiczna.
