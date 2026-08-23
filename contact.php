<?php
/**
 * contact.php — Kontaktformular Hotel am Neckar
 *
 * Wird erst nach Go-live auf IONOS aktiv. Lokal (python3 -m http.server /
 * GitHub Pages) wird PHP nicht ausgeführt; das Formular läuft dort im
 * Demo-Modus über js/main.js.
 *
 * Ablauf: POST → Honeypot-Prüfung → serverseitige Validierung →
 * mail() an info@hotelamneckar.de → Redirect auf danke.html.
 * Bei Fehlern: Redirect zurück auf index.html?fehler=1#kontakt
 */

declare(strict_types=1);

$empfaenger  = 'info@hotelamneckar.de';
$betreffText = 'Anfrage über hotelamneckar.de';
$absender    = 'info@hotelamneckar.de';   // From-Adresse muss auf der eigenen Domain liegen (IONOS)

/* ------------------------------------------------------------ Hilfsfunktionen */

/** Rohwert aus dem POST holen, säubern und trimmen. */
function feld(string $name): string
{
    $wert = $_POST[$name] ?? '';
    if (!is_string($wert)) {
        return '';
    }
    $wert = str_replace("\0", '', $wert);
    return trim($wert);
}

/** Zeilenumbrüche entfernen — schützt Header vor Injection. */
function kopfzeile(string $wert): string
{
    return trim(str_replace(["\r", "\n"], ' ', $wert));
}

/** Nicht-ASCII-Anteile für Header MIME-kodieren. */
function mimeKopf(string $wert): string
{
    $wert = kopfzeile($wert);
    if ($wert === '' || preg_match('/^[\x20-\x7E]*$/', $wert) === 1) {
        return $wert;
    }
    return '=?UTF-8?B?' . base64_encode($wert) . '?=';
}

function zurueckMitFehler(): void
{
    header('Location: index.html?fehler=1#kontakt', true, 303);
    exit;
}

function zumDank(): void
{
    header('Location: danke.html', true, 303);
    exit;
}

/* -------------------------------------------------------------- Zugriffsschutz */

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Location: index.html#kontakt', true, 303);
    exit;
}

/* Honeypot: Das Feld „website“ ist im Formular versteckt und muss leer bleiben.
   Bots bekommen die Dankeseite, es wird aber nichts versendet. */
if (feld('website') !== '') {
    zumDank();
}

/* ------------------------------------------------------------------ Eingaben */

$name    = feld('name');
$vorname = feld('vorname');
$email   = feld('email');
$telefon = feld('telefon');

/* Das Formular auf index.html nutzt das Textarea-Feld „anfrage“ — beide Namen akzeptieren. */
$nachricht = feld('nachricht');
if ($nachricht === '') {
    $nachricht = feld('anfrage');
}

$datenschutz = feld('datenschutz');

/* ---------------------------------------------------------------- Validierung */

if ($name === '' || $vorname === '' || $nachricht === '') {
    zurueckMitFehler();
}

if ($datenschutz === '') {
    zurueckMitFehler();   // Einwilligung ist Pflicht
}

$emailGeprueft = filter_var($email, FILTER_VALIDATE_EMAIL);
if ($emailGeprueft === false) {
    zurueckMitFehler();
}

/* Längen begrenzen (einfacher Missbrauchsschutz) */
$laenge = function (string $wert): int {
    return function_exists('mb_strlen') ? mb_strlen($wert, 'UTF-8') : strlen($wert);
};

if ($laenge($name) > 100 || $laenge($vorname) > 100 || $laenge($telefon) > 60
    || $laenge($emailGeprueft) > 254 || $laenge($nachricht) > 5000) {
    zurueckMitFehler();
}

/* Telefon: nur plausible Zeichen zulassen, sonst verwerfen */
if ($telefon !== '' && preg_match('/^[0-9 +().\/-]{5,60}$/', $telefon) !== 1) {
    zurueckMitFehler();
}

/* ------------------------------------------------------------- E-Mail bauen */

$zeit = date('d.m.Y H:i');

$text  = "Neue Anfrage über das Kontaktformular auf hotelamneckar.de\r\n";
$text .= "-----------------------------------------------------------\r\n\r\n";
$text .= "Name:       " . $vorname . ' ' . $name . "\r\n";
$text .= "E-Mail:     " . $emailGeprueft . "\r\n";
$text .= "Telefon:    " . ($telefon !== '' ? $telefon : 'keine Angabe') . "\r\n";
$text .= "Einwilligung Datenschutz: erteilt\r\n";
$text .= "Eingegangen: " . $zeit . " Uhr\r\n\r\n";
$text .= "Nachricht:\r\n";
$text .= str_replace(["\r\n", "\r", "\n"], "\r\n", $nachricht) . "\r\n";

$betreff = mimeKopf($betreffText);

$antwortName = mimeKopf($vorname . ' ' . $name);

$header   = [];
$header[] = 'MIME-Version: 1.0';
$header[] = 'Content-Type: text/plain; charset=UTF-8';
$header[] = 'Content-Transfer-Encoding: 8bit';
$header[] = 'From: ' . mimeKopf('Hotel am Neckar Website') . ' <' . $absender . '>';
$header[] = 'Reply-To: ' . $antwortName . ' <' . $emailGeprueft . '>';
$header[] = 'X-Mailer: PHP/' . phpversion();

$gesendet = @mail($empfaenger, $betreff, $text, implode("\r\n", $header));

if ($gesendet !== true) {
    zurueckMitFehler();
}

zumDank();
