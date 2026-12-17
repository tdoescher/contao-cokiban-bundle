# Umstellung von Version 3 auf Version 4

Version 4 benötigt Contao 5.7 oder 6, PHP 8.3 und ein modernes Seitenlayout. `.html5`-Templates werden nicht mehr unterstützt.

## 1. Template-Namen in der Konfiguration

Alte Template-Namen unter `groups` müssen durch die Namen der Twig-Templates ersetzt werden. Contao bricht bei Namen mit `analytics_`, `ce_`, `fe_`, `js_` oder `mod_` am Anfang mit einer Meldung ab, weil diese Inhalte sonst ohne Zustimmung geladen würden.

| Version 3 | Version 4 |
|---|---|
| `analytics_google` | `analytics/google` |
| `ce_googlemaps_embed` | `content_element/googlemaps_embed` |

Dasselbe gilt für die Einträge unter `replacements`.

**Andere alte Namen erkennt die Prüfung nicht.** Nach der Umstellung deshalb immer kontrollieren, dass vor der Zustimmung keine externen Dienste geladen werden.

## 2. Analyse-Scripte und andere eigene Templates

Templates, die keine Inhaltselemente sind, werden nicht mehr automatisch geschützt. Sie müssen den Inhalt selbst umschließen:

```twig
{{ cokiban_wrapper_open('analytics/google') }}
    <script async src="..."></script>
{{ cokiban_wrapper_close('analytics/google') }}
```

## 3. Entfernte Templates

| Entfernt | Ersatz |
|---|---|
| `cokiban.html5` | `page/_cokiban.html.twig` |
| `ce_cokiban_replacement.html5` | `content_element/cokiban_replacement.html.twig` |
| `js_cokiban.html5` | Einbindung in `page/layout.html.twig`, siehe README |

## 4. Eigene Templates

- Die globale Twig-Variable `cokiban` gibt es nicht mehr. In **page/_cokiban.html.twig** steht sie weiterhin zur Verfügung, in allen anderen Templates liefert `cokiban_config()` die Daten.
- `cokiban.config` ist entfallen, `cokiban.cookies` ist jetzt eine Liste. Eigene Kopien von **page/_cokiban.html.twig** müssen die Attribute `data-cokiban-config` und `data-cokiban-cookies` aus dem aktuellen Template übernehmen.
- `|insert_tag|raw` durch `|cokiban_html` ersetzen, sonst fehlen ab Contao 6 die Links.

## 5. Konfigurationsdatei

Contao 6 lädt nur noch `config/config.yaml`. Eine `config.yml` wird ohne Fehlermeldung ignoriert.

## 6. Alpine.js

Cokiban benötigt kein Alpine.js mehr. Nutzt das Theme Alpine.js nicht selbst, kann es entfernt werden.

- Ohne Alpine.js wird `Alpine.store('cokiban')` durch `window.Cokiban` ersetzt. Lädt das Theme Alpine.js selbst und Cokiban davor, funktioniert auch der bisherige Aufruf.
- Cokiban stellt das Präfix `data-x-` nicht mehr für Alpine.js ein. Themes mit eigenen `data-x-`-Attributen müssen es selbst setzen, sonst reagieren diese Elemente nicht mehr:

```js
Alpine.prefix('data-x-'); // vor Alpine.start()
```

- Die Attribute von Cokiban heißen jetzt `data-cokiban-…` statt `data-x-…`, zum Beispiel `data-cokiban-bind`. Eigene Templates mit Cokiban-Attributen müssen angepasst werden.
- Bundle und Theme immer zusammen aktualisieren und das Theme neu bauen. Passen JavaScript und Templates nicht zusammen, fehlen Banner und Platzhalter, und gesperrte Inhalte bleiben gesperrt.

## 7. Zustimmung

- Ist die Zustimmung nach Ablauf von `days` abgelaufen, bleiben die Inhalte gesperrt, bis der Besucher erneut zustimmt. Bisher wurden sie trotz geöffnetem Banner geladen.
- Nimmt der Besucher eine Zustimmung zurück, wird die Seite neu geladen (ab 4.0.1). So laufen bereits geladene Scripte nicht weiter.
- `accept('…')` speichert nur noch den angegebenen Cookie. Unbekannte Namen werden ignoriert.
- `cookie_consent_update` wird als `{ event: 'cookie_consent_update' }` an den `dataLayer` übergeben. Auslöser im Google Tag Manager prüfen, die auf dieses Ereignis reagieren.

## Unverändert

Inserttags, CSS-Variablen und die Funktionen der JavaScript-Schnittstelle (`openBanner`, `openHint`, `accept`, `valid`) funktionieren wie in Version 3.
