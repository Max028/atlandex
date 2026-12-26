// Un piccolo interprete BASIC scritto per Atlandex: quanto basta per i listati dei libri degli anni '70.
// Hamurabi: versione BASIC di David H. Ahl, resa di pubblico dominio dall'autore nel 2022. Testi tradotti per Atlandex; le regole sono le stesse.
const HAMURABI=`10 PRINT TAB(32);"HAMURABI"
20 PRINT TAB(15);"CREATIVE COMPUTING  MORRISTOWN, NEW JERSEY"
30 PRINT:PRINT:PRINT
80 PRINT "PROVA A GOVERNARE L'ANTICA SUMERIA"
90 PRINT "PER UN MANDATO DI DIECI ANNI.":PRINT
95 D1=0: P1=0
100 Z=0: P=95:S=2800: H=3000: E=H-S
110 Y=3: A=H/Y: I=5: Q=1
210 D=0
215 PRINT:PRINT:PRINT "HAMURABI:  MI PREGIO DI RIFERIRTI CHE": Z=Z+1
217 PRINT "NELL'ANNO";Z;",";D;"PERSONE SONO MORTE DI FAME,";I;"SONO ARRIVATE IN CITTA',"
218 P=P+I
227 IF Q>0 THEN 230
228 P=INT(P/2)
229 PRINT "UNA TERRIBILE PESTILENZA!  META' DEL POPOLO E' MORTO."
230 PRINT "LA POPOLAZIONE ORA E' DI";P
232 PRINT "LA CITTA' POSSIEDE";A;"ACRI."
235 PRINT "HAI RACCOLTO";Y;"STAIA PER ACRO."
250 PRINT "I TOPI HANNO MANGIATO";E;"STAIA."
260 PRINT "ORA HAI";S;"STAIA NEI GRANAI.": PRINT
270 IF Z=11 THEN 860
310 C=INT(10*RND(1)): Y=C+17
312 PRINT "LA TERRA SI VENDE A";Y;"STAIA PER ACRO."
320 PRINT "QUANTI ACRI VUOI COMPRARE";
321 INPUT Q: IF Q<0 THEN 850
322 IF Y*Q<=S THEN 330
323 GOSUB 710
324 GOTO 320
330 IF Q=0 THEN 340
331 A=A+Q: S=S-Y*Q: C=0
334 GOTO 400
340 PRINT "QUANTI ACRI VUOI VENDERE";
341 INPUT Q: IF Q<0 THEN 850
342 IF Q<A THEN 350
343 GOSUB 720
344 GOTO 340
350 A=A-Q: S=S+Y*Q: C=0
400 PRINT
410 PRINT "QUANTE STAIA VUOI DARE DA MANGIARE AL POPOLO";
411 INPUT Q
412 IF Q<0 THEN 850
418 REM *** VUOI USARE PIU' GRANO DI QUELLO CHE C'E' NEI GRANAI?
420 IF Q<=S THEN 430
421 GOSUB 710
422 GOTO 410
430 S=S-Q: C=1: PRINT
440 PRINT "QUANTI ACRI VUOI SEMINARE";
441 INPUT D: IF D=0 THEN 511
442 IF D<0 THEN 850
444 REM *** VUOI SEMINARE PIU' ACRI DI QUELLI CHE HAI?
445 IF D<=A THEN 450
446 GOSUB 720
447 GOTO 440
449 REM *** IL GRANO BASTA PER LA SEMINA?
450 IF INT(D/2)<=S THEN 455
452 GOSUB 710
453 GOTO 440
454 REM *** C'E' ABBASTANZA GENTE PER COLTIVARE?
455 IF D<10*P THEN 510
460 PRINT "MA HAI SOLO";P;"PERSONE PER LAVORARE I CAMPI!  ALLORA,"
470 GOTO 440
510 S=S-INT(D/2)
511 GOSUB 800
512 REM *** IL RACCOLTO!
515 Y=C: H=D*Y: E=0
521 GOSUB 800
522 IF INT(C/2)<>C/2 THEN 530
523 REM *** I TOPI SONO SCATENATI!!
525 E=INT(S/C)
530 S=S-E+H
531 GOSUB 800
532 REM *** NASCE QUALCHE BAMBINO
533 I=INT(C*(20*A+S)/P/100+1)
539 REM *** QUANTI HANNO LA PANCIA PIENA?
540 C=INT(Q/20)
541 REM *** ORRORE, IL 15% DI PROBABILITA' DI PESTILENZA
542 Q=INT(10*(2*RND(1)-.3))
550 IF P<C THEN 210
551 REM *** SONO MORTI IN TROPPI? VIENI CACCIATO
552 D=P-C: IF D>.45*P THEN 560
553 P1=((Z-1)*P1+D*100/P)/Z
555 P=C: D1=D1+D: GOTO 215
560 PRINT: PRINT "HAI FATTO MORIRE DI FAME";D;"PERSONE IN UN ANNO!!!"
565 PRINT "PER QUESTO PESSIMO GOVERNO NON SOLO SEI STATO"
566 PRINT "MESSO SOTTO ACCUSA E CACCIATO, MA TI HANNO"
567 PRINT "ANCHE DICHIARATO CANAGLIA NAZIONALE!!!!": GOTO 990
710 PRINT "HAMURABI:  RIPENSACI.  HAI SOLO"
711 PRINT S;"STAIA DI GRANO.  ALLORA,"
712 RETURN
720 PRINT "HAMURABI:  RIPENSACI.  POSSIEDI SOLO";A;"ACRI.  ALLORA,"
730 RETURN
800 C=INT(RND(1)*5)+1
801 RETURN
850 PRINT: PRINT "HAMURABI:  NON POSSO FARE QUELLO CHE CHIEDI."
855 PRINT "TROVATI UN ALTRO AMMINISTRATORE!!!!!"
857 GOTO 990
860 PRINT "NEI TUOI 10 ANNI DI GOVERNO E' MORTO DI FAME, IN MEDIA,"
862 PRINT "IL";P1;"PER CENTO DEL POPOLO OGNI ANNO, CIOE' IN TUTTO"
865 PRINT D1;"PERSONE!!": L=A/P
870 PRINT "HAI COMINCIATO CON 10 ACRI A PERSONA E HAI FINITO CON"
875 PRINT L;"ACRI A PERSONA.": PRINT
880 IF P1>33 THEN 565
885 IF L<7 THEN 565
890 IF P1>10 THEN 940
892 IF L<9 THEN 940
895 IF P1>3 THEN 960
896 IF L<10 THEN 960
900 PRINT "UN GOVERNO FANTASTICO!!!  CARLO MAGNO, DISRAELI E"
905 PRINT "JEFFERSON INSIEME NON AVREBBERO FATTO DI MEGLIO!":GOTO 990
940 PRINT "LA TUA MANO PESANTE RICORDA NERONE E IVAN IV."
945 PRINT "IL POPOLO (QUEL CHE NE RESTA) TI TROVA SGRADEVOLE E,"
950 PRINT "FRANCAMENTE, TI DETESTA!!":GOTO 990
960 PRINT "POTEVI FARE UN PO' MEGLIO, MA"
965 PRINT "NON E' ANDATA POI COSI' MALE.";INT(P*.8*RND(1));"PERSONE"
970 PRINT "SAREBBERO FELICI DI VEDERTI ASSASSINATO, MA TUTTI ABBIAMO"
975 PRINT "I NOSTRI PICCOLI PROBLEMI."
990 PRINT: FOR N=1 TO 10: PRINT CHR$(7);: NEXT N
995 PRINT "PER ORA ADDIO.": PRINT
999 END`;

function* eseguiBasic(listato){
  const pezzi=[],inizio={}; // tutte le istruzioni in fila; inizio: numero di riga -> posizione
  for(const riga of listato.split("\n")){
    const m=/^\s*(\d+)\s*(.*)$/.exec(riga);if(!m)continue;
    inizio[m[1]]=pezzi.length;
    const tok=m[2].match(/REM.*|"[^"]*"?|\d*\.?\d+|<=|>=|<>|(?:PRINT|INPUT|IF|THEN|GOTO|GOSUB|RETURN|FOR|TO|STEP|NEXT|LET|END|INT|RND|TAB|CHR\$|ABS)|[A-Z]\d?\$?|\S/g)||[];
    let st=[];for(const t of tok){if(t===":"){pezzi.push({n:m[1],t:st});st=[]}else st.push(t)}pezzi.push({n:m[1],t:st});
  }
  const v={},pila=[],cicli={};let i=0,col=0;
  const num=x=>{const a=Math.abs(x),s=a&&(a<1e-2||a>=1e9)?a.toExponential(5):String(+a.toPrecision(6));return(x<0?"-":" ")+s.replace(/^0\./,".")+" "};
  while(i<pezzi.length){
    const {n,t}=pezzi[i];let p=0,salta=i+1;
    const errore=m=>{throw new Error(`${m} alla riga ${n}`)},prendi=x=>{if(t[p]!==x)errore("Errore di sintassi");p++};
    const vai=r=>r in inizio?inizio[r]:errore("Riga inesistente "+r);
    const base=()=>{const k=t[p++];
      if(k==="("){const x=espr();prendi(")");return x}
      if(k==="-")return-base();if(k==="+")return base();
      if(k==="INT"||k==="RND"||k==="ABS"||k==="CHR$"){prendi("(");const x=espr();prendi(")");return k==="INT"?Math.floor(x):k==="RND"?Math.random():k==="ABS"?Math.abs(x):String.fromCharCode(x)}
      if(k&&k[0]==='"')return k.replace(/^"|"$/g,"");
      if(/^[\d.]/.test(k))return+k;if(/^[A-Z]\d?$/.test(k))return v[k]??0;errore("Errore di sintassi")};
    const prod=()=>{let x=base();while(t[p]==="*"||t[p]==="/"){const o=t[p++],y=base();if(o==="/"&&!y)errore("Divisione per zero");x=o==="*"?x*y:x/y}return x};
    const espr=()=>{let x=prod();while(t[p]==="+"||t[p]==="-")x=t[p++]==="+"?x+prod():x-prod();return x};
    const fai=function*(){const k=t[p];
      if(!k||k.startsWith("REM"))return;p++;
      if(k==="PRINT"){let s="",acapo=true;const metti=x=>{s+=x;for(const c of x)if(c>=" ")col++};
        while(p<t.length){acapo=true;if(t[p]===";"){p++;acapo=false}else if(t[p]===","){p++;metti(" ".repeat(14-col%14));acapo=false}
          else if(t[p]==="TAB"){p++;prendi("(");const c=espr();prendi(")");metti(" ".repeat(Math.max(0,c-col)))}else{const x=espr();metti(typeof x==="number"?num(x):x)}}
        if(acapo){s+="\n";col=0}yield{scrivi:s}}
      else if(k==="INPUT"){const nome=t[p++];for(let x="? ";;x="?? "){const r=((yield{scrivi:x,leggi:true})??"").trim().replace(",",".");if(r!==""&&isFinite(r)){v[nome]=+r;break}yield{scrivi:"SCRIVI UN NUMERO\n"}}col=0}
      else if(k==="IF"){const a=espr(),o=t[p++],b=espr();prendi("THEN");
        const ok=o==="="?a===b:o==="<"?a<b:o===">"?a>b:o==="<="?a<=b:o===">="?a>=b:o==="<>"?a!==b:errore("Errore di sintassi");
        if(!ok)while(pezzi[salta]&&pezzi[salta].n===n)salta++;else if(/^\d/.test(t[p]))salta=vai(t[p]);else yield*fai()}
      else if(k==="GOTO")salta=vai(t[p]);
      else if(k==="GOSUB"){pila.push(salta);salta=vai(t[p])}
      else if(k==="RETURN")salta=pila.pop()??errore("RETURN senza GOSUB");
      else if(k==="FOR"){const x=t[p++];prendi("=");v[x]=espr();prendi("TO");const fine=espr();let passo=1;if(t[p]==="STEP"){p++;passo=espr()}cicli[x]={fine,passo,da:salta}}
      else if(k==="NEXT"){const x=t[p],c=cicli[x]||errore("NEXT senza FOR");v[x]+=c.passo;if(c.passo>0?v[x]<=c.fine:v[x]>=c.fine)salta=c.da}
      else if(k==="END")salta=pezzi.length;
      else{const x=k==="LET"?t[p++]:k;if(!/^[A-Z]\d?$/.test(x))errore("Errore di sintassi");prendi("=");v[x]=espr()}};
    yield*fai();i=salta;
  }
}
window.GIOCO_basic=(box,terminale)=>{
  const t=terminale(box,"Scrivi un numero"),d=document.createElement("details");let vivo=true;
  d.className="listato";d.innerHTML="<summary>Leggi il programma in BASIC</summary><pre tabindex=\"0\"></pre>";d.lastChild.textContent=HAMURABI;box.append(d);
  (async()=>{const g=eseguiBasic(HAMURABI);let r=g.next();
    while(!r.done&&vivo){t.scrivi(r.value.scrivi.replace(/\x07/g,""));const riga=r.value.leggi?await t.leggi():undefined;if(!vivo)return;r=g.next(riga)}
    if(vivo)t.fine("Programma finito. Premi Chiudi e poi Gioca per un nuovo mandato.")
  })().catch(e=>{if(vivo)t.fine("Il programma si è fermato: "+e.message)});
  return()=>{vivo=false;t.chiudi();box.replaceChildren()};
};
