class Environment {

    obstacles = [];

    constructor(width, height) {
        this.width = width;
        this.height = height;
    }

    addObstacle(o) {
        this.obstacles.push(o);
    }

    // return true if state  x,y is under an obstacle
    underObstacle(x, y) {
        for (let i = 0; i < this.obstacles.length; i++) {
            if (this.obstacles[i].isUnder(x, y)) {
                return true;
            }
        }
        return false;
    }

}
