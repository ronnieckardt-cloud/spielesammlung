/**
 * Einladungslinks: `…/#/konto/<Code>` öffnet gleich „Neues Konto“, der Code steht schon da.
 *
 * Der Code hängt hinter dem Rautezeichen, der Webserver bekommt ihn also nie zu sehen. Die Adresse beginnt absichtlich mit `#/konto`:
 * Ein Gerät, das noch die alte Fassung im Vorrat hat, landet dann wenigstens auf der Anmeldeseite.
 */
export function codeAusAdresse(teil: string | undefined): string {
  return teil && /^[a-z0-9-]{3,24}$/i.test(teil) ? teil.toUpperCase() : '';
}

export const einladungslink = (basis: string, code: string): string => `${basis}#/konto/${code}`;
