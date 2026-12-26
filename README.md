# Atlandex

**Atlante dei linguaggi di programmazione e non solo.**

→ **[Apri l'atlante](https://max028.github.io/atlandex/)**

86 schede su linguaggi e formati, dai pionieri degli anni '40 a oggi. Ognuna racconta storia, uso, pregi e difetti, ha comandi ed esempi, e si veste nello stile del suo linguaggio. 42 schede eseguono codice vero nel browser, senza installare niente.

È un progetto amatoriale e dimostrativo, pensato per chi comincia e per gli appassionati. Non è affiliato a chi ha creato i linguaggi: nomi, loghi e marchi appartengono ai rispettivi proprietari.

## Come funziona

È un sito statico: `index.html` è la pagina, `rt/` contiene i motori, scaricati solo quando si preme Esegui. Alcuni file hanno `.wasm` aggiunto al nome o sono compressi: li ricompone `rt/shim.js`.

Per provarlo in locale serve un piccolo server web, per esempio:

```
python -m http.server 8000
```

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

Classifiche di popolarità: [TIOBE Index](https://www.tiobe.com/tiobe-index/) e [Stack Overflow Developer Survey](https://survey.stackoverflow.co/2026/technology).

## Licenza

Il codice e i testi di Atlandex sono open source con [licenza MIT](LICENSE).

La licenza MIT non copre il materiale di altri: i motori e i giochi in `rt/`, compresi i sorgenti modificati in `rt/doom/src` e `rt/giochi/src`, seguono le licenze elencate sopra. Nomi, loghi e marchi restano dei rispettivi proprietari; il logo SVG è distribuito con licenza CC BY-NC-SA 2.5.

Realizzato con l'aiuto di Claude.
