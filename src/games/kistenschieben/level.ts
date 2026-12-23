/**
 * Box Push — die Level, als Textraster.
 *
 * `#` Wand, `.` Ziel, `$` Kiste, `*` Kiste auf Ziel, `@` Spieler, `+` Spieler auf Ziel.
 *
 * Die ersten sechs sind von Hand gebaut und bringen die Regeln bei. Alle weiteren kommen aus
 * einer **Rückwärtssuche**: Man beginnt mit den Kisten auf ihren Zielen und zieht sie so lange
 * weg, bis es nicht weiter weg geht. Was dabei herauskommt, ist die schwerste Aufstellung, die
 * ein Raum überhaupt hergibt. Aus rund 74.000 solchen Räumen sind diese hier nach Zahl der
 * Schübe und der Kistenwechsel ausgesucht (wer die Kiste wechseln muss, muss planen).
 *
 * `loesung` ist die kürzeste überhaupt (o, u, l, r; groß = Schub). Sie ist zugleich der
 * Beweis, dass es geht, und die Bestmarke. Wer ein Level ändert, muss sie neu rechnen — der
 * Test spielt jede nach.
 */
export type Raetsel = { zeilen: readonly string[]; loesung: string };

export const RAETSEL: readonly Raetsel[] = [
  // 1
  {
    zeilen: [
      '#######',
      '#     #',
      '#  @  #',
      '#  $  #',
      '#  .  #',
      '#     #',
      '#######',
    ],
    loesung: 'U',
  },
  // 2
  {
    zeilen: [
      '########',
      '#      #',
      '#  $  .#',
      '#  @   #',
      '#      #',
      '########',
    ],
    loesung: 'loRRR',
  },
  // 3
  {
    zeilen: [
      '########',
      '#      #',
      '# $   .#',
      '#      #',
      '# $   .#',
      '#  @   #',
      '########',
    ],
    loesung: 'lloRRRRolllloRRRR',
  },
  // 4
  {
    zeilen: [
      '########',
      '#      #',
      '#  $   #',
      '#      #',
      '#     .#',
      '#  @   #',
      '########',
    ],
    loesung: 'ooloRRRorUU',
  },
  // 5
  {
    zeilen: [
      '########',
      '#      #',
      '#  $   #',
      '# ###  #',
      '#     .#',
      '#  @   #',
      '########',
    ],
    loesung: 'olloorRRRorUU',
  },
  // 6
  {
    zeilen: [
      '#########',
      '#       #',
      '# $ $ $ #',
      '#       #',
      '#       #',
      '# . . . #',
      '#   @   #',
      '#########',
    ],
    loesung: 'oooloolUUUooorrUUUooorrUUU',
  },
  // 7
  {
    zeilen: [
      '########',
      '#@ #####',
      '# $#####',
      '# $  ..#',
      '##### *#',
      '########',
    ],
    loesung: 'uuRRRRlllloorUluRRR',
  },
  // 8
  {
    zeilen: [
      '#####',
      '#@  #',
      '#$$ #',
      '# $##',
      '#..##',
      '#. ##',
      '#####',
    ],
    loesung: 'UUUooorruLUoolUU',
  },
  // 9
  {
    zeilen: [
      '#######',
      '#+.   #',
      '# $ $ #',
      '####  #',
      '#######',
    ],
    loesung: 'uRorrruulOroLLLuRorruulOroLL',
  },
  // 10
  {
    zeilen: [
      '######',
      '###..#',
      '###$ #',
      '#@ $$#',
      '#.   #',
      '######',
    ],
    loesung: 'urrrOLOuulloRurroOlUruLL',
  },
  // 11
  {
    zeilen: [
      '########',
      '# *#####',
      '#... $@#',
      '### $$ #',
      '#####  #',
      '########',
    ],
    loesung: 'LLLLrrrruulOroLLLuRorruulOroLL',
  },
  // 12
  {
    zeilen: [
      '########',
      '#   ####',
      '#    ..#',
      '####$$ #',
      '####@ ##',
      '########',
    ],
    loesung: 'rOroLLLolluRRRRuulOroLLolluRRR',
  },
  // 13
  {
    zeilen: [
      '######',
      '###@.#',
      '### .#',
      '#  $ #',
      '#  $ #',
      '###  #',
      '######',
    ],
    loesung: 'uruuLOlluRRoroolUruLuurOOOuullloRRurO',
  },
  // 14
  {
    zeilen: [
      '#####',
      '#.  #',
      '#.  #',
      '##$ #',
      '##  #',
      '##$$#',
      '##@.#',
      '#####',
    ],
    loesung: 'rOOlOOroLuuuruulOroOloorUUUUlOOroL',
  },
  // 15
  {
    zeilen: [
      '#######',
      '###   #',
      '### $ #',
      '###   #',
      '###$# #',
      '#+*.  #',
      '#######',
    ],
    loesung: 'RROOrruuLLLroorroollUUUorruulLoorroLolUUU',
  },
  // 16
  {
    zeilen: [
      '######',
      '#@ ###',
      '#. ###',
      '#  ###',
      '#  $ #',
      '# $. #',
      '#  ###',
      '######',
    ],
    loesung: 'uuuuurOOurroLLOloorUUlURurroLululOOOrUluR',
  },
  // 17
  {
    zeilen: [
      '########',
      '#@  . ##',
      '#   $$ #',
      '#### . #',
      '####  ##',
      '########',
    ],
    loesung: 'rrrrULrruLulOOLolluRRRurroLoLLuRorUlllloRR',
  },
  // 18
  {
    zeilen: [
      '########',
      '##  ####',
      '#    $@#',
      '#.  $$.#',
      '##### .#',
      '########',
    ],
    loesung: 'LLrruulOroLuLLLoorUluRRRoLrrUlllloorUluRRR',
  },
  // 19
  {
    zeilen: [
      '######',
      '###@ #',
      '# $$$#',
      '#    #',
      '###$.#',
      '### .#',
      '###..#',
      '######',
    ],
    loesung: 'rUUlUUooroolUUlloRRurUUlOroLoorUUUoollluRRorU',
  },
  // 20
  {
    zeilen: [
      '######',
      '##   #',
      '##   #',
      '##$  #',
      '#@$$##',
      '#.  ##',
      '#..###',
      '######',
    ],
    loesung: 'urrOOuulloROrroollUUUUrOlooorruLolUUUruLooorruLolUUlUorruL',
  },
  // 21
  {
    zeilen: [
      '#######',
      '#  ####',
      '#.$ $@#',
      '#   $.#',
      '# .####',
      '#  ####',
      '#######',
    ],
    loesung: 'uLLoLUrrroLullluurOloRoolUUrRRoLulloorUluRuulOOrorruLolU',
  },
  // 22
  {
    zeilen: [
      '########',
      '###@ ###',
      '###$$..#',
      '#  $   #',
      '#  .  ##',
      '########',
    ],
    loesung: 'rUULulloRRRorruLuLLoRurOlllluRRoroolUruLulloRRorRuuLOloR',
  },
  // 23
  {
    zeilen: [
      '#######',
      '#  .. #',
      '# #.  #',
      '#  $  #',
      '###$$##',
      '###@ ##',
      '#######',
    ],
    loesung: 'rOOLruulOOrroolUUoollluuRROulloorRurruLLuurOOloolluuRloorruUruulOOOurroL',
  },
  // 24
  {
    zeilen: [
      '########',
      '#  #####',
      '# $@####',
      '#  $  ##',
      '#   $  #',
      '####...#',
      '########',
    ],
    loesung: 'UrruulOLolluRRRurroLoLLuRorUluRolllloRloorUUluRRloorUrUolluRRorU',
  },
  // 25
  {
    zeilen: [
      '#######',
      '#@ ####',
      '#$$####',
      '# $   #',
      '#.  # #',
      '#  .. #',
      '#######',
    ],
    loesung: 'UURloorUURuullORoolUruurrrooLLUluRolOloorUUruullORoolUrrU',
  },
  // 26
  {
    zeilen: [
      '########',
      '#+. ####',
      '#.  ####',
      '## $####',
      '##  ####',
      '## $$  #',
      '##     #',
      '########',
    ],
    loesung: 'uruurOuluurORlloorUoloorUUluuurroLulOOOOuuuurrrroLLLulOOOrooLruLurUluurroLulOOOO',
  },
  // 27
  {
    zeilen: [
      '########',
      '####  .#',
      '#@ #...#',
      '# $$$ ##',
      '# $    #',
      '####   #',
      '########',
    ],
    loesung: 'uuRRRurOOOloRuuulllloorUluRRROLrroolUruLuurOOloRuulllloorURlluRRROuurOO',
  },
  // 28
  {
    zeilen: [
      '########',
      '#   ####',
      '#   $@##',
      '## $$ ##',
      '####   #',
      '#### . #',
      '##### .#',
      '##### .#',
      '########',
    ],
    loesung: 'LUoLolluRuRRorUUUlOurruulOroolluRooolLuRorUUrUUoolluRooollolluRorUluRRorUUrU',
  },
  // 29
  {
    zeilen: [
      '#######',
      '# .####',
      '#.. ###',
      '#. $###',
      '##  $@#',
      '## $$ #',
      '###   #',
      '#######',
    ],
    loesung: 'LLrruullOlORlOloorUrULuurOuurrooLLulOOOrUUrruulOroLLruulOlOOroLuuurroLulOO',
  },
  // 30
  {
    zeilen: [
      '#######',
      '###@ ##',
      '### $ #',
      '# $$  #',
      '#    $#',
      '#  ## #',
      '# ....#',
      '#######',
    ],
    loesung: 'rUruUllOurroolUluluurrrOOLLoroolUUruruulllolooRUUluRRloooRorrUUUolLolUUluRooororUruLLolUU',
  },
  // 31
  {
    zeilen: [
      '########',
      '#+.  ###',
      '# .#$  #',
      '#.$    #',
      '# $ $  #',
      '#####  #',
      '########',
    ],
    loesung: 'uuRRRlloorrUrULrruulOroolluLuRooolluluuROOurrorruLLLLulOOurrrrruulOroLLLLuRRorruulOroLLLulO',
  },
  // 32
  {
    zeilen: [
      '########',
      '#   ####',
      '#     ##',
      '# $$ $@#',
      '#  #$..#',
      '#### ..#',
      '########',
    ],
    loesung: 'uullOOurroLoLUoLolluRluurORRorUlllloorURurrruullORooLLuRorUUluRooollolluuRRRorUUoollolUluRRRorU',
  },
  // 33
  {
    zeilen: [
      '#######',
      '#+    #',
      '# $$$ #',
      '### $##',
      '###   #',
      '###  .#',
      '### ..#',
      '#######',
    ],
    loesung: 'rrUUUooolluRorUorruLUUruulOOOOroLLLuRorUUUlOurruullORoooolluRorUUUUluRolOOroolluRorUUUU',
  },
  // 34
  {
    zeilen: [
      '#######',
      '#   ###',
      '# #   #',
      '#... $#',
      '# $  .#',
      '#$$#  #',
      '#@ ####',
      '#######',
    ],
    loesung: 'OORluurOOlORRorrULuLroolollUUrRurOlllURuulOOOrrruLolluurOrooollUUUrrorroLuulllooorrUruulluulOO',
  },
  // 35
  {
    zeilen: [
      '########',
      '#   ####',
      '#$$ #@ #',
      '#.   $ #',
      '#..#$  #',
      '#  . ###',
      '########',
    ],
    loesung: 'ruLLLoollUURRRlluurrOrroolULLoolluRUrruulllOOrrrrruLolllluurrrOullloorUluRoooolUUrrRurroLLLLoorUluRRurroLLLolU',
  },
  // 36
  {
    zeilen: [
      '########',
      '#     .#',
      '# $   .#',
      '# .#$$ #',
      '##.$@###',
      '##  ####',
      '########',
    ],
    loesung: 'OOlolluRorRurroLLuuuLulOOloorURRoLuruullOloRRorUorruLollulloRRRRuLLolluururrOulloloorrrruruLoolluRRolllluururrOroLollUUoorruLolU',
  },
  // 37
  {
    zeilen: [
      '########',
      '####   #',
      '####. .#',
      '### .  #',
      '###  # #',
      '### $  #',
      '#@$ $ ##',
      '# $ . ##',
      '########',
    ],
    loesung: 'RluRROORoorruuLuLOuLulloRRorOOlUruruuLOlluRorOOloRRlulUruLulloRRorruuLOlluRorOOurroO',
  },
  // 38
  {
    zeilen: [
      '#######',
      '###  ##',
      '###  ##',
      '#@$   #',
      '#.#$. #',
      '#. $$##',
      '#.   ##',
      '#######',
    ],
    loesung: 'uuurrrOOOuuLulloooRRUUruLooolluuRRorroLLoorUUluullooRluurroOrruLollluurrurOllluRoloorrUorruLuLLulOrrroolUruLLrooroolUUUruuLLoRurO',
  },
  // 39
  {
    zeilen: [
      '########',
      '#@ .####',
      '# # ####',
      '#  $   #',
      '## $$..#',
      '#  $ #.#',
      '#  #   #',
      '########',
    ],
    loesung: 'uurRRUrroLLLoolluuRuROrruLrruullOurrooolllluuRORorruuullOloloRlloorrUUluurrurrooolLrruuulloORorUllulloRRlOlloorrUUluurroRoLuulloRRlOO',
  },
  // 40
  {
    zeilen: [
      '########',
      '#@ ..###',
      '#   $ ##',
      '#..# $##',
      '# $    #',
      '###  $ #',
      '#####  #',
      '#####  #',
      '########',
    ],
    loesung: 'rrrUUUrUoloolluluRRuROrruLruulOOroLLLuRorUolOOrUluurroLulOOroLLolUluuROOuuRurOOroLLruullolooRUrruuurruulOOroLulOOroLLLolU',
  },
];

export const LEVEL = RAETSEL.map((r) => r.zeilen);
