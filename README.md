# Cookie-Banner für Contao, konfiguriert über die config.yaml

Dieses Modul erzeugt ein Cookie-Banner, das rein über die **config.yaml** von Contao konfiguriert und eingebunden wird.

## Voraussetzungen

- Contao 5.7 oder 6
- PHP 8.3 oder höher
- Ein modernes Seitenlayout (**page/layout.html.twig**)

Für ältere Contao-Versionen, klassische Layouts und `.html5`-Templates gibt es Version 3. Hinweise zur Umstellung stehen in der [UPGRADE.md](UPGRADE.md).

## Twig-Support

Das Bundle enthält eine angepasste Version des Templates **content\_element/\_base.html.twig**, sie wird automatisch geladen:

```twig
{% extends "@Contao/content_element/_base.html.twig" %}

{% block wrapper %}
    {{ cokiban_wrapper_open() }}
        {{ parent() }}
    {{ cokiban_wrapper_close() }}
    {{ cokiban_replacement() }}
{% endblock %}
```

Templates, die **content\_element/\_base.html.twig** nicht verwenden, können manuell mit ``{{ cokiban_wrapper_open() }}`` und ``{{ cokiban_wrapper_close() }}`` umschlossen werden. ``{{ cokiban_replacement() }}`` gibt den Platzhalter aus, der ohne Zustimmung angezeigt wird.

Bei Inhaltselementen wird der Name des Templates automatisch erkannt. Bei allen anderen Templates gibt man ihn an, er muss dem Eintrag unter `groups` entsprechen:

```twig
{{ cokiban_wrapper_open('analytics/google') }}
    <script async src="..."></script>
{{ cokiban_wrapper_close('analytics/google') }}
```

Alternativ kann der Name beim Einbinden mitgegeben werden:

```twig
{% include('analytics/google.html.twig') with { template: 'analytics/google' } %}
```

In eigenen Templates ersetzt der Filter `cokiban_html` Inserttags und erhält dabei das HTML. Der Contao-Filter `insert_tag` entfernt ab Contao 6 zum Beispiel Links.

## Scripte & Styles

Cokiban benötigt keine weiteren Bibliotheken.

Das Banner lässt sich per JavaScript über `window.Cokiban` steuern:

```js
window.Cokiban.openBanner();
window.Cokiban.accept('mediaYoutube');
```

Lädt ein Theme selbst Alpine.js, steht dieselbe Schnittstelle auch über `Alpine.store('cokiban')` bereit. Dafür muss das Script von Cokiban **vor** Alpine.js geladen werden.

JavaScript und Stylesheet werden im eigenen Template **page/layout.html.twig** eingebunden:

```twig
{% extends "@Contao/page/layout.html.twig" %}

{% block body_content %}
    {% add "cokiban_css" to stylesheets %}
        <link rel="stylesheet" href="/bundles/cokiban/cokiban.min.css">
    {% endadd %}

    {% add "cokiban_js" to body %}
        <script src="/bundles/cokiban/cokiban.min.js"></script>
    {% endadd %}

    {{ parent() }}
{% endblock %}
```

Wer das Theme selbst baut (esbuild, webpack, ...), kann die Dateien über diese Pfade einbinden:

```
public/bundles/cokiban/cokiban.min.js
public/bundles/cokiban/cokiban.min.css
public/bundles/cokiban/cokiban.js
public/bundles/cokiban/cokiban.scss
```

### Aussehen anpassen

Das Banner setzt fremde Styles zurück (`all: initial` / `all: revert`). Eigene Anpassungen brauchen deshalb `#cokiban` im Selektor und müssen nach dem Stylesheet des Banners geladen werden. Für die meisten Anpassungen genügen die Variablen:

```css
#cokiban {
  --cokiban-max-width: 600px;
  --cokiban-spacing: 0.5em;                            /* Abstand zum Bildschirmrand */
  --cokiban-border-radius: 0.5em;
  --cokiban-background: hsl(0, 0%, 100%);
  --cokiban-border: hsl(0, 0%, 85%);
  --cokiban-cookie: hsl(0, 0%, 95%);                   /* Hintergrund der einzelnen Cookies */
  --cokiban-font: hsl(0, 0%, 20%);
  --cokiban-font-hover: hsl(0, 0%, 40%);
  --cokiban-font-family: system-ui;
  --cokiban-focus: hsl(0, 0%, 20%);                    /* Fokusrahmen */
  --cokiban-switch: hsl(0, 0%, 50%);                   /* Ausgeschaltete Schalter */
  --cokiban-button: hsl(0, 0%, 90%);
  --cokiban-button-hover: hsl(0, 0%, 80%);
  --cokiban-button-font: hsl(0, 0%, 20%);
  --cokiban-button-accept: hsl(140, 60%, 30%);         /* auch eingeschaltete Schalter */
  --cokiban-button-accept-hover: hsl(140, 60%, 20%);
  --cokiban-button-accept-font: hsl(0, 0%, 100%);
  --cokiban-icon-color: hsl(32, 42%, 50%);
}

#cokiban .cokiban__button {
  font-weight: 600;
}
```

### Platzhalter

Für das Template **content\_element/cokiban\_replacement.html.twig** verwende ich diesen CSS-Code:

```css
.content-cokiban-replacement__replacement {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #000;
}
.content-cokiban-replacement__background {
  position: absolute;
  inset: 0;
  height: 100%;
  width: 100%;
  pointer-events: none;
  user-select: none;
  opacity: 0.5;
  object-fit: cover;
}
.content-cokiban-replacement__text {
  position: relative;
  max-width: 600px;
  padding: 1em;
  color: #fff;
  text-align: center;
}
```

## Barrierefreiheit

Banner und Hinweis sind als Dialog ausgezeichnet und vollständig per Tastatur bedienbar. Der Fokus springt beim Öffnen in das Banner, bleibt bis zum Schließen darin und kehrt danach zum auslösenden Link zurück.

- Eigene Banner-Templates müssen `role="dialog"`, `aria-modal`, `aria-labelledby` und die zugehörigen IDs aus **page/\_cokiban.html.twig** übernehmen.
- Bei geänderten Farben auf ausreichenden Kontrast achten, auch bei `--cokiban-focus` und `--cokiban-switch` (mindestens 3:1 zum Hintergrund).

## Content-Security-Policy

Das Stylesheet kommt ohne eingebettete `data:`-Bilder aus. Das Script benötigt kein `'unsafe-eval'` in `script-src`.

## Konfiguration

Die Konfiguration wird der **config/config.yaml** hinzugefügt. Contao 6 lädt nur noch Dateien mit der Endung **.yaml**, eine vorhandene **config.yml** wird ohne Fehlermeldung ignoriert. Dann fehlen das Banner und die Sperre der Inhalte.

Tipp: Der Übersicht halber kann man die Konfiguration in eine eigene **config/cokiban.yaml** auslagern und in der **config.yaml** importieren:

```yaml
imports:
  - { resource: cokiban.yaml }
```

```yaml
cokiban:
  disable_token: 'custom-token'  ##### Optional - Deaktiviert das Plugin mittels GET-Parameter (https://website.com/?custom-token)
  hide_token: 'custom-token'     ##### Optional - Blendet das Banner mittels GET-Parameter aus (https://website.com/?custom-token)
  banners:
    alias:                       ##### Alias des Startpunktes für diese Konfiguration, alternativ "global" für einen globalen Banner
      id: 'main'                 ##### Optional - Manuelles Setzen einer ID für das Cookiebanner, ohne Angabe wird die ID des Startpunktes verwendet
      version: 1                 ##### Durch das Erhöhen wird das Banner beim Besucher erneut angezeigt
      days: 30                   ##### Tage bis das Banner erneut angezeigt wird, 0 für nie
      google_consent_mode: false ##### Wenn true, wird die Funktion gtag('consent','update',{...}) für den Google Consent Mode v2 ausgeführt
      groups:                    ##### Gruppierungen der Cookie-Auswahl
        tracking:                ##### Alias der Gruppe
          analytics:             ##### Alias des Cookies, Liste der Templates, die erst nach dem Akzeptieren des Cookies angezeigt werden
            - 'analytics/google'
        media:
          googlemaps:
            - 'content_element/googlemaps_embed'
            - 'content_element/googlemaps_html'
          youtube:
            - 'content_element/youtube'
      pages:                       ##### Alias oder ID der Seiten, auf denen das Banner nicht angezeigt werden soll
        - 'impressum'
        - 'datenschutz'
      # template: 'page/_mein_cokiban' ##### Optional - Eigenes Template (ohne .html.twig), ohne Angabe wird "page/_cokiban" verwendet
  translations:                ##### Übersetzungen
    de:                        ##### Kürzel der Sprache, als Fallback wird die erste angegebene Sprache verwendet
      banner:
        main_headline: 'Wir verwenden Cookies'
        main_text: 'Um unsere Website für Sie optimal zu gestalten, verwenden wir Cookies. Weitere Informationen zu Cookies und Ihren Möglichkeiten, Ihre Privacy-Einstellungen anzupassen, finden Sie in unserer {{link_open::datenschutz}}Datenschutzerklärung{{link_close}}.'
        save_button_text: 'Speichern & schließen'
        save_button_title: 'Cookie-Einstellungen speichern'
        accept_button_text: 'Alle akzeptieren'
        accept_button_title: 'Alle Cookies akzeptieren'
        close_button_text: 'Schließen'      ##### Button im Hinweis
        close_button_title: 'Hinweis schließen'
        details_headline: 'Cookie Details'
        details_link_text: 'Cookie Details'
        details_link_title: 'Details anzeigen'
        details_back_link_text: 'zurück'
        details_back_link_title: 'zurück zur Übersicht'
        footer_links:        ##### oder footer_text
          - '{{link::impressum}}'
          - '{{link::datenschutz}}'
        footer_text: '{{link::datenschutz}} {{link::impressum}}'
        switch_true: 'aktiviert'
        switch_false: 'deaktiviert'
      button:                ##### Übersetzungen für die Inserttags
        text: 'Zeige Cookiebanner!'
        title: 'Cookiebanner öffnen'
      groups:                ##### Übersetzungen der Gruppen
        mandatory:
          headline: 'Notwendige Cookies'
          text: 'Diese Cookies ermöglichen grundlegende Funktionen und sind für die einwandfreie Funktion der Website erforderlich.'
        tracking:
          headline: 'Statistiken'
          text: 'Wir nutzen Google Analytics um zu verstehen, wie unsere Website genutzt wird und sie entsprechend zu verbessern.'
        media:
          headline: 'Externe Medien'
          text: 'Um Ihre Nutzererfahrung zu verbessern, greifen wir auf externe Services und Medien zurück. Ich willige ein, dass verschiedene Daten (insbesondere gekürzte IP-Adresse, Informationen zum Browser und Betriebssystem) an Unternehmen in Ländern ohne angemessenes Datenschutzniveau übermittelt werden. Sie können die Services hier einzeln aktivieren oder deaktivieren:'
      cookies:                ##### Übersetzungen der einzelnen Cookies
        analytics:
          headline: 'Google Analytics'
          text: '<a href="{{link_url::datenschutz}}#google-analytics" title="Google Analytics Datenschutzerklärung" target="_blank" rel="noopener">Google Analytics Datenschutzerklärung</a>'
        googlemaps:
          headline: 'Google Maps'
          text: '<a href="{{link_url::datenschutz}}#google-maps" title="Google Maps Datenschutzerklärung" target="_blank" rel="noopener">Google Maps Datenschutzerklärung</a>'
        youtube:
          headline: 'YouTube'
          text: '<a href="{{link_url::datenschutz}}#youtube" title="Youtube Datenschutzerklärung" target="_blank" rel="noopener">Youtube Datenschutzerklärung</a>'
      replacements:                                                       ##### Platzhalter je Template, ohne Angabe wird kein Platzhalter erzeugt
        content_element/googlemaps_embed:
          button: '{{cokiban::button}}'
          text: 'Um diesen Inhalt zu sehen, akzeptieren Sie bitte den Cookie für GoogleMaps.'
          background: 'files/map.webp'                                 ##### UUID oder Pfad einer Bild-Datei
        content_element/youtube:
          button: '{{cokiban::button}}'
          text: 'Um diesen Inhalt zu sehen, akzeptieren Sie bitte den Cookie für YouTube.'
          background: 'f74e15a7-7ec3-13eb-8a1d-ef99f142b2bc'          ##### UUID oder Pfad einer Bild-Datei
          # template: 'content_element/cokiban_replacement_youtube' ##### Optional - Eigenes Template, ohne Angabe wird "content_element/cokiban_replacement" verwendet
```

## Link zum Cookiebanner / Inserttag

Um einen Link zu erzeugen, der das Cookiebanner öffnet, gibt es drei Inserttags:

```
{{cokiban::button}} -> <a href="#" role="button" aria-haspopup="dialog" class="button" title="Cookiebanner öffnen">Zeige Cookiebanner!</a>
{{cokiban}}         -> <a href="#" role="button" aria-haspopup="dialog" title="Cookiebanner öffnen">Zeige Cookiebanner!</a>
```

und:

```
{{cokiban_open::cssClass}} -> <a href="#" role="button" aria-haspopup="dialog" class="cssClass" title="Cookiebanner öffnen">
{{cokiban_open}}           -> <a href="#" role="button" aria-haspopup="dialog" title="Cookiebanner öffnen">
{{cokiban_close}}          -> </a>
```
