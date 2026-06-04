class GameArea {

    // COSTRUTTORE: viene chiamato quando si fa "new GameArea(...)" in index.html
    // riceve larghezza, altezza (in celle) e quanti pixel vale una cella
    constructor(width, height, pixelsPerState) {
        this.components = [];                                       // array vuoto che conterrà tutti i componenti del gioco (ostacoli, guardie, player, goal)
        this.canvas = document.createElement("canvas");            // crea un elemento canvas HTML (il "foglio" su cui si disegna)
        this.canvas.setAttribute("style", "border: 1px solid black"); // aggiunge un bordo nero al canvas così si vede dove inizia e finisce
        this.pixelsPerState = pixelsPerState;                      // salva quanti pixel vale una cella (nel gioco è 30)
        this.canvas.width = width * pixelsPerState;                // imposta la larghezza del canvas in pixel (20 celle * 30px = 600px)
        this.canvas.height = height * pixelsPerState;              // imposta l'altezza del canvas in pixel (20 celle * 30px = 600px)
        this.start();                                              // chiama subito il metodo start() per avviare il gioco
    }

    start() {
        this.context = this.canvas.getContext("2d");                            // ottiene il "pennello" 2D del canvas, serve per disegnare forme e colori
        document.body.insertBefore(this.canvas, document.body.childNodes[0]);  // inserisce il canvas nel body HTML, prima di tutti gli altri elementi (quindi appare in cima alla pagina)
        this.interval = setInterval(() => this.updateGameArea(), 16);           // ogni 16ms chiama updateGameArea() — usa arrow function così this rimane GameArea.
                                                                                // IMPORTANTE: non usa .bind() perché updateGameArea viene sovrascritta in index.html,
                                                                                // e l'arrow function la cerca ogni volta al momento dell'esecuzione, trovando quella nuova
    }

    clear() {
        this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);   // cancella tutto il canvas (da 0,0 fino a larghezza e altezza totale)
                                                                                // serve perché ogni frame si ridisegna tutto da zero, altrimenti i componenti lascerebbero una scia
    }

    addComponent(component) {
        this.components.push(component);    // aggiunge un componente (ostacolo, guardia, player...) all'array this.components
                                            // tutti i componenti in questo array vengono disegnati ad ogni frame
    }

    // riceve una guardia (component rosso) e disegna le 4 zone di visione nelle direzioni cardinali
    // si ferma se trova un ostacolo o il bordo della mappa
    drawVision(guard) {
        let pps = this.pixelsPerState;          // salva in una variabile corta i pixel per cella (30), per comodità
        let gx = Math.round(guard.x / pps);     // calcola la colonna (coordinata X in celle) della guardia dividendo i pixel per pps
        let gy = Math.round(guard.y / pps);     // calcola la riga (coordinata Y in celle) della guardia dividendo i pixel per pps
                                                // Math.round() serve perché la guardia si muove a velocità 2px, quindi potrebbe non essere esattamente su multipli di 30
        let range = guard.visionRange;          // salva il raggio di visione della guardia (4 celle)

        this.context.fillStyle = "rgba(255, 0, 0, 0.2)";   // imposta il colore di riempimento: rosso semitrasparente (0.2 = 20% opaco)

        // VISIONE A DESTRA: parte dalla cella subito a destra della guardia e va fino a range celle
        for (let i = 1; i <= range; i++) {
            if (gx + i >= env.width) break;             // se si supera il bordo destro della mappa, smette di disegnare
            if (env.underObstacle(gx + i, gy)) break;  // se c'è un ostacolo, la visione è bloccata, smette di disegnare
            this.context.fillRect((gx + i) * pps, gy * pps, pps, pps);  // disegna il quadrato rosso semitrasparente nella cella
        }

        // VISIONE A SINISTRA: stessa logica ma verso sinistra
        for (let i = 1; i <= range; i++) {
            if (gx - i < 0) break;                      // se si supera il bordo sinistro della mappa, smette
            if (env.underObstacle(gx - i, gy)) break;  // se c'è un ostacolo, smette
            this.context.fillRect((gx - i) * pps, gy * pps, pps, pps);
        }

        // VISIONE IN BASSO: stessa logica ma verso il basso
        for (let i = 1; i <= range; i++) {
            if (gy + i >= env.height) break;            // se si supera il bordo inferiore della mappa, smette
            if (env.underObstacle(gx, gy + i)) break;  // se c'è un ostacolo, smette
            this.context.fillRect(gx * pps, (gy + i) * pps, pps, pps);
        }

        // VISIONE IN ALTO: stessa logica ma verso l'alto
        for (let i = 1; i <= range; i++) {
            if (gy - i < 0) break;                      // se si supera il bordo superiore della mappa, smette
            if (env.underObstacle(gx, gy - i)) break;  // se c'è un ostacolo, smette
            this.context.fillRect(gx * pps, (gy - i) * pps, pps, pps);
        }
    }

    // questo metodo viene chiamato ogni 16ms da setInterval in start()
    // ATTENZIONE: in index.html viene SOVRASCRITTA con una versione che aggiunge la logica di vittoria/sconfitta
    // questa versione base non viene mai usata nel gioco finale
    updateGameArea() {
        this.clear();   // cancella il canvas prima di ridisegnare tutto

        // scorre tutti i componenti e per quelli rossi (guardie) disegna il raggio di visione
        for (const component of this.components) {
            if (component.color === "red") {
                this.drawVision(component);
            }
        }

        // disegna il percorso A* del player in verde semitrasparente
        ga.context.fillStyle = "rgba(0, 255, 0, 0.2)";
        for (let path of ga.paths) {            // scorre tutti i percorsi salvati in ga.paths
            for (let state of path) {           // per ogni cella del percorso
                ga.context.fillRect(state.x * PPS, state.y * PPS, PPS, PPS);   // disegna un quadrato verde semitrasparente
            }
        }

        // aggiorna e ridisegna tutti i componenti (ostacoli, guardie, player, goal)
        for (const component of this.components) {
            component.update();     // update() disegna il componente e ne aggiorna la posizione
        }
    }
}
