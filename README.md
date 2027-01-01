# Atlandex

**Atlante dei linguaggi di programmazione e non solo.**

[![Atlandex: Atlante regge il mondo, accanto ai nomi di alcuni linguaggi](anteprima.png)](https://max028.github.io/atlandex/)

→ **[Apri l'atlante](https://max028.github.io/atlandex/)** · [Tutte le schede](https://max028.github.io/atlandex/#categorie) · [Da dove comincio?](https://max028.github.io/atlandex/#percorsi) · [Linea del tempo](https://max028.github.io/atlandex/#tempo)

92 schede su linguaggi e formati, dai pionieri degli anni '40 a oggi. Ognuna racconta storia, uso, pregi e difetti, ha comandi ed esempi, e si veste nello stile del suo linguaggio. 46 schede eseguono codice vero nel browser, senza installare niente.

È un progetto amatoriale e dimostrativo, pensato per chi comincia e per gli appassionati. Non è affiliato a chi ha creato i linguaggi: nomi, loghi e marchi appartengono ai rispettivi proprietari.

## Ogni linguaggio ha il suo stile

Colori, caratteri, forme e animazioni vengono dal logo, dai siti o dall'epoca del linguaggio. La scheda del BASIC sembra un Commodore 64, quella di Visual Basic è fatta di finestre di Windows 95, quella di HolyC copia TempleOS.

![Nove schede, ognuna con uno stile diverso: BASIC, Visual Basic, HolyC, Bash, Sonic Pi, Scratch, LaTeX, GLSL e Python](schede.jpg)

## Cosa c'è dentro

- **[92 schede](https://max028.github.io/atlandex/#categorie)** divise per categoria: storia, a cosa serve, curiosità, pregi e difetti, strumenti, comandi ed esempi.
- **Parentele**: da quali linguaggi deriva ognuno e che cosa ne ha preso.
- **[Nove percorsi](https://max028.github.io/atlandex/#percorsi)** per scegliere da dove partire: da zero, come alle superiori, siti, videogiochi, app per il telefono…
- **[Prima dei linguaggi](https://max028.github.io/atlandex/#prefazione)**: dal telaio Jacquard al Fortran, passando per i cavi dell'ENIAC.
- **[Linea del tempo](https://max028.github.io/atlandex/#tempo)** con gli alberi di famiglia, **[confronto](https://max028.github.io/atlandex/#confronta)** tra linguaggi e **[classifiche](https://max028.github.io/atlandex/#classifiche)** di popolarità.
- **Ricerca** in tutto l'atlante: si apre anche con il tasto `/`.

## Programmi storici da provare

Ognuno sta nella scheda del linguaggio con cui è stato scritto, con la sua storia.

| Programma | Anno | Scheda |
|---|---|---|
| [Computer dell'Apollo 11](https://max028.github.io/atlandex/#asm/gioca) | 1969 | Assembly |
| [Hamurabi](https://max028.github.io/atlandex/#basic/gioca) | 1973 | BASIC |
| [Zork I](https://max028.github.io/atlandex/#lisp/gioca) | 1980 | Lisp |
| [Doom](https://max028.github.io/atlandex/#c/gioca), con i livelli liberi di Freedoom | 1993 | C |
| [Pico's School e Happy Wheels](https://max028.github.io/atlandex/#actionscript/gioca), sui siti degli autori | 1999, 2010 | ActionScript |
| [TempleOS](https://max028.github.io/atlandex/#holyc/gioca), un sistema operativo intero | anni 2000 | HolyC |
| [Minecraft](https://max028.github.io/atlandex/#java/gioca), la versione del 2009 | 2009 | Java |
| [2048](https://max028.github.io/atlandex/#javascript/gioca) | 2014 | JavaScript |
| [Celeste Classic](https://max028.github.io/atlandex/#lua/gioca) | 2015 | Lua |

## Come funziona

È un sito statico: `index.html` è la pagina, `rt/` contiene i motori, scaricati solo quando si preme Esegui. Alcuni file hanno `.wasm` aggiunto al nome o sono compressi: li ricompone `rt/shim.js`.

Per provarlo in locale serve un piccolo server web, per esempio:

```
python -m http.server 8000
```

| Cartella o file | Contenuto |
|---|---|
| `index.html` | tutto l'atlante: testi, stili e codice |
| `rt/` | i motori dei linguaggi e i giochi |
| `schede/` | una pagina semplice per ogni linguaggio, per i motori di ricerca e per chi naviga senza JavaScript |

## Hai trovato un errore?

In fondo a ogni scheda c'è «Segnala un errore in questa scheda». Oppure [apri una segnalazione qui](https://github.com/Max028/atlandex/issues/new/choose): correzioni storiche, link rotti e problemi grafici sono i benvenuti. Se correggi una data o un fatto, indica la fonte.

## Motori e progetti usati

I motori sono opera dei rispettivi progetti e restano sotto le loro licenze.

| Linguaggio | Motore | Licenza |
|---|---|---|
| Python | [CPython](https://www.python.org/) con [Pyodide](https://pyodide.org/) | PSF, MPL 2.0 |
| TypeScript | [TypeScript](https://www.typescriptlang.org/) | Apache 2.0 |
| Go | [Go](https://go.dev/) 1.12 | BSD |
| C, C++ | [LLVM / clang](https://llvm.org/) | Apache 2.0 con eccezioni LLVM |
| Objective-C | clang con [libobjc2](https://github.com/gnustep/libobjc2) | MIT |
| C, il gioco Doom | [Doom](https://github.com/id-Software/DOOM) di id Software con [doomgeneric](https://github.com/ozkl/doomgeneric), musica AdLib da [Chocolate Doom](https://www.chocolate-doom.org/) e Nuked OPL3, sorgente modificato in [`rt/doom/src`](rt/doom/src); livelli e musiche di [Freedoom](https://freedoom.github.io/) | GPL 2; BSD |
| Assembly, computer dell'Apollo 11 | programma [Luminary 099](https://github.com/chrislgarry/Apollo-11); simulatore yaAGC di Ronald Burkey con [webAGC](https://github.com/michaelfranzl/webAGC) di Michael Franzl, sorgente in [`rt/giochi/src`](rt/giochi/src) | pubblico dominio; GPL 2 o successiva |
| Lisp, il gioco Zork I | [Zork I](https://github.com/historicalsource/zork1) con [JSZM](https://github.com/DLehenbauer/jszm) | MIT; pubblico dominio |
| BASIC, il gioco Hamurabi | listato di David H. Ahl da [BASIC Computer Games](https://github.com/coding-horror/basic-computer-games), interprete di Atlandex | pubblico dominio |
| JavaScript, il gioco 2048 | [2048](https://github.com/gabrielecirulli/2048) di Gabriele Cirulli | MIT |
| C#, Visual Basic | [.NET e Roslyn](https://github.com/dotnet) | MIT |
| Java | javac di [OpenJDK](https://openjdk.org/), [TeaVM](https://teavm.org/) | GPL 2 con Classpath Exception, Apache 2.0 |
| Kotlin | [Kotlin](https://kotlinlang.org/) | Apache 2.0 |
| Scala | [Scala 3](https://www.scala-lang.org/) e Scala.js | Apache 2.0 |
| Rust | [rustc e Miri](https://github.com/rust-lang/miri) | MIT o Apache 2.0 |
| Swift | [Swift](https://www.swift.org/) | Apache 2.0 |
| Dart | [Dart](https://dart.dev/) | BSD |
| Ruby | [CRuby](https://www.ruby-lang.org/) con ruby.wasm | Ruby o BSD |
| PHP | [PHP](https://www.php.net/) 7.4 | PHP License |
| Perl | [Perl](https://www.perl.org/) con [WebPerl](https://webperl.zero-g.net/) | Artistic o GPL |
| Lua | [Lua](https://www.lua.org/) con wasmoon | MIT |
| Luau | [Luau](https://github.com/luau-lang/luau) di Roblox | MIT |
| Zig | [Zig](https://ziglang.org/) 0.17, compilato in WebAssembly dal [playground di zigtools](https://github.com/zigtools/playground), con [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) | MIT |
| Bash | [GNU Bash](https://www.gnu.org/software/bash/) su [Linux](https://kernel.org/) (Alpine), [v86](https://github.com/copy/v86) | GPL 3, GPL 2, BSD |
| R | [R](https://www.r-project.org/) con [webR](https://docs.r-wasm.org/) | GPL, MIT |
| MATLAB | [GNU Octave](https://octave.org/) | GPL 3 |
| Fortran | [f2c](https://www.netlib.org/f2c/) e clang | permissiva (AT&T/Lucent) |
| COBOL | [GnuCOBOL](https://gnucobol.sourceforge.io/) e clang | GPL 3, LGPL 3 |
| Assembly | [Keystone](https://www.keystone-engine.org/) e [Unicorn](https://www.unicorn-engine.org/) | GPL 2 |
| SQL | [SQLite](https://sqlite.org/) con [sql.js](https://sql.js.org/) | pubblico dominio, MIT |
| Clojure | [Scittle](https://github.com/babashka/scittle) | EPL 1.0 |
| Lisp | [BiwaScheme](https://www.biwascheme.org/) | MIT |
| YAML, Markdown | [js-yaml](https://github.com/nodeca/js-yaml), [marked](https://marked.js.org/) | MIT |

Tre programmi restano su altri siti e si caricano solo quando li apri; quelli di ActionScript sono semplici link: Minecraft Classic su [classic.minecraft.net](https://classic.minecraft.net/) di Mojang, TempleOS su [TempleOS-Web](https://templeosweb.netlify.app/) con l'emulatore [HEMU](https://github.com/ParkerrDev/HEMU) di ParkerrDev, Celeste Classic sulla [pagina itch.io](https://maddymakesgamesinc.itch.io/celesteclassic) di Maddy Thorson e Noel Berry. TempleOS è di Terry A. Davis, in pubblico dominio.

Classifiche di popolarità: [TIOBE Index](https://www.tiobe.com/tiobe-index/) e [Stack Overflow Developer Survey](https://survey.stackoverflow.co/2026/technology).

## Licenza

Il codice e i testi di Atlandex sono open source con [licenza MIT](LICENSE).

La licenza MIT non copre il materiale di altri: i motori e i giochi in `rt/`, compresi i sorgenti modificati in `rt/doom/src` e `rt/giochi/src`, seguono le licenze elencate sopra. Nomi, loghi e marchi restano dei rispettivi proprietari; il logo SVG è distribuito con licenza CC BY-NC-SA 2.5.

Realizzato con l'aiuto di Claude.
