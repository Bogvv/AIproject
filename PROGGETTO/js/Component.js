class Component {

    // COSTRUTTORE: crea un componente generico (ostacolo, guardia, player, goal)
    // il colore determina il comportamento: "red" = guardia, "green" = player, "blue" = ostacolo, "yellow" = goal
    constructor(width, height, speedX, speedY, x, y, color, ctx) {
        this.width = width;       // larghezza del quadratino in pixel
        this.height = height;     // altezza del quadratino in pixel
        this.speedX = speedX;     // velocità orizzontale in pixel per frame (guardie: 2, player/ostacoli: 0)
        this.speedY = speedY;     // velocità verticale in pixel per frame (guardie: 2, player/ostacoli: 0)
        this.x = x;               // posizione X attuale in pixel
        this.y = y;               // posizione Y attuale in pixel
        this.color = color;       // colore del componente, determina anche il comportamento in newPos()
        this.ctx = ctx;           // il "pennello" del canvas, serve per disegnare con fillRect()
        this.pathIndex = 0;       // indice che indica quale cella del percorso A* sta raggiungendo la guardia in questo momento

        this.nextDX = 0;          // prossimo spostamento orizzontale del player (-1 sinistra, 0 fermo, 1 destra), impostato dal listener dei tasti
        this.nextDY = 0;          // prossimo spostamento verticale del player (-1 su, 0 fermo, 1 giù), impostato dal listener dei tasti
        this.direction = 1;       // direzione di pattugliamento della guardia: 1 = va avanti nel percorso, -1 = torna indietro
        this.visionRange = 4;     // quante celle può vedere la guardia nelle 4 direzioni
    }

    // chiamato ogni frame da updateGameArea() per ogni componente
    update() {
        this.ctx.fillStyle = this.color;                        // imposta il colore di disegno
        this.ctx.fillRect(this.x, this.y, this.width, this.height);  // disegna il quadratino nella posizione attuale
        this.newPos();                                           // aggiorna la posizione per il frame successivo
    }

    // aggiorna la posizione del componente in base al suo tipo (guardia o player)
    newPos() {

        if (this.color === "red") {
            // --- LOGICA GUARDIA ---
            let target = this.myPath[this.pathIndex];   // prende la cella di destinazione attuale dal percorso A* (es. {x:6, y:3})
            if (!target) return;                        // se non c'è una cella target (percorso vuoto), non fa nulla ed esce

            let tx = target.x * 30;     // converte la coordinata X della cella in pixel (cella 6 = pixel 180)
            let ty = target.y * 30;     // converte la coordinata Y della cella in pixel

            // muove la guardia verso il target orizzontalmente
            if (this.x < tx) this.x += this.speedX;        // se è a sinistra del target, si sposta a destra di speedX pixel
            else if (this.x > tx) this.x -= this.speedX;   // se è a destra del target, si sposta a sinistra di speedX pixel

            // muove la guardia verso il target verticalmente
            if (this.y < ty) this.y += this.speedY;        // se è sopra il target, si sposta in giù di speedY pixel
            else if (this.y > ty) this.y -= this.speedY;   // se è sotto il target, si sposta in su di speedY pixel

            // controlla se la guardia ha raggiunto esattamente il target
            if (this.x === tx && this.y === ty) {
                this.pathIndex += this.direction;   // avanza al prossimo punto del percorso (o torna indietro se direction è -1)

                // se ha superato la fine del percorso, inverte la direzione
                if (this.pathIndex >= this.myPath.length) {
                    this.pathIndex = this.myPath.length - 2;    // torna alla penultima cella (non all'ultima che ha già raggiunto)
                    this.direction = -1;                         // cambia direzione: ora torna indietro
                }
                // se ha superato l'inizio del percorso, inverte di nuovo la direzione
                if (this.pathIndex < 0) {
                    this.pathIndex = 1;     // va alla seconda cella (non alla prima che ha già raggiunto)
                    this.direction = 1;     // cambia direzione: ora va avanti
                }
            }

        } else if (this.color === "green") {
            // --- LOGICA PLAYER ---
            // calcola la nuova posizione in pixel sommando lo spostamento (nextDX/nextDY * 30 = una cella intera)
            let nx = this.x + this.nextDX * 30;
            let ny = this.y + this.nextDY * 30;

            let cellX = nx / 30;    // converte la nuova posizione X da pixel a coordinate cella
            let cellY = ny / 30;    // converte la nuova posizione Y da pixel a coordinate cella

            // controlla che la nuova posizione sia valida prima di muoversi
            if (cellX >= 0 && cellX < env.width &&      // deve essere dentro la mappa orizzontalmente
                cellY >= 0 && cellY < env.height &&     // deve essere dentro la mappa verticalmente
                !env.underObstacle(cellX, cellY)) {     // non deve essere sopra un ostacolo
                this.x = nx;    // applica il movimento: aggiorna X
                this.y = ny;    // applica il movimento: aggiorna Y
            }
            // se la mossa non era valida, x e y restano invariati (il player non si muove)

            this.nextDX = 0;    // resetta lo spostamento X a 0, aspetta il prossimo tasto premuto
            this.nextDY = 0;    // resetta lo spostamento Y a 0, aspetta il prossimo tasto premuto
        }
    }

    // controlla se questa guardia vede il player
    // la guardia vede solo in linea retta nelle 4 direzioni cardinali, fino a visionRange celle
    // se c'è un ostacolo in mezzo, la visuale è bloccata
    seesPlayer(player) {
        let gx = Math.round(this.x / 30);  // coordinata X della guardia in celle (Math.round perché si muove a 2px, potrebbe non essere multiplo esatto di 30)
        let gy = Math.round(this.y / 30);  // coordinata Y della guardia in celle
        let px = player.x / 30;            // coordinata X del player in celle (il player si muove a celle intere, quindi è sempre multiplo di 30)
        let py = player.y / 30;            // coordinata Y del player in celle

        // la guardia vede solo in linea retta: player e guardia devono essere nella stessa riga O nella stessa colonna
        // se sono su riga E colonna diversa (diagonale), la guardia non vede
        if (gx !== px && gy !== py) return false;

        // calcola la distanza (Manhattan) tra guardia e player
        let dist = Math.abs(gx - px) + Math.abs(gy - py);
        if (dist > this.visionRange) return false;  // se è troppo lontano (oltre 4 celle), non vede

        // controlla che non ci siano ostacoli tra guardia e player
        if (gx === px) {
            // stessa colonna: scansiona le celle in verticale tra guardia e player
            let minY = Math.min(gy, py);    // prende la Y più in alto tra i due
            let maxY = Math.max(gy, py);    // prende la Y più in basso tra i due
            for (let y = minY + 1; y < maxY; y++) {        // scorre le celle intermedie (esclude le celle di guardia e player stessi)
                if (env.underObstacle(gx, y)) return false;    // se trova un ostacolo nel mezzo, la visuale è bloccata: non vede
            }
        } else {
            // stessa riga: scansiona le celle in orizzontale tra guardia e player
            let minX = Math.min(gx, px);    // prende la X più a sinistra tra i due
            let maxX = Math.max(gx, px);    // prende la X più a destra tra i due
            for (let x = minX + 1; x < maxX; x++) {        // scorre le celle intermedie
                if (env.underObstacle(x, gy)) return false;    // se trova un ostacolo nel mezzo, non vede
            }
        }

        return true;    // se ha passato tutti i controlli: stessa riga/colonna, nel raggio, nessun ostacolo in mezzo → la guardia vede il player
    }
}
