# Pakkauslista

Kännykkään asennettava web-sovellus (PWA) reissuun pakkaamisen muistilistaksi.
Toimii ilman verkkoyhteyttä, ja tiedot tallentuvat vain puhelimeen.

## Asennus puhelimeen (Android / Chrome)

1. Avaa Chromessa https://letkujalka.github.io/pakkauslista/
2. Valitse Chromen valikosta ⋮ **Lisää aloitusnäytölle** / **Asenna sovellus**.
3. Sovellus aukeaa jatkossa omasta kuvakkeestaan koko näytön tilassa.

Päivitykset tulevat automaattisesti: uusi versio otetaan käyttöön, kun
sovellus avataan seuraavan kerran julkaisun jälkeen.

## Toiminta

- **Kuittaus:** tavaran napautus merkitsee sen pakatuksi, uusi napautus poistaa merkinnän.
- **Ei mukaan:** pitkä painallus merkitsee, ettei tavaraa oteta tällä kertaa
  mukaan. Tavara himmenee eikä sitä lasketa pakattaviin. Uusi pitkä painallus
  tai napautus palauttaa sen listalle. Saman voi tehdä myös Muokkaa-tilassa
  pelkällä napautuksella.
- **Kaksi saraketta:** tavarat näkyvät kahdessa sarakkeessa, jotta kategoria
  mahtuu kerralla ruudulle.
- **Kategoriat:** vaatteet, urheiluvermeet, hygienia, elektroniikka ja muu.
  Otsikon napautus pienentää tai avaa kategorian; otsikossa näkyy pakattujen määrä.
- **Edistymispalkki** näyttää ylhäällä, montako tavaraa on pakattu.
- **Lisäys:** alareunassa kirjoitetaan tavara ja valitaan kategoria
  (tai "+ Uusi kategoria").
- **Muokkaa:** näyttää ×-napit, joilla tavaroita voi poistaa.
- **Oletuksena ei mukaan:** passi, työn henkilökortti, TUVE-kone,
  piilolinssisetit, pitkät kalsongit ja koko Urheiluvermeet-kategoria
  (`DEFAULT_SKIP` tiedostossa `app.js`).
- **Nollaa:** tyhjentää kuittaukset seuraavaa reissua varten ja palauttaa
  "ei mukaan" -merkinnät oletuksiin; tavarat säilyvät.

## Julkaisu

GitHub Actions julkaisee sovelluksen GitHub Pagesiin aina, kun main-haaraan
tulee muutos (`.github/workflows/pages.yml`). Käyttöönotto kerran:
Settings → Pages → Source: **GitHub Actions**.

Kun tiedostot muuttuvat, kasvata `sw.js`:n `CACHE`-numeroa, jotta puhelimet
hakevat uuden version.
