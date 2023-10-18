
abstract class Being {
    protected world: World;
    protected spawned: boolean = false;
    protected x: number;
    protected y: number;
    protected energy: number;
    protected matter: number;
    protected gene: number;
    protected lastTick: number;

    constructor(world: World, gene: number = 0, energy: number = 50, matter: number = 10)
    {
        this.world = world;
        this.energy = energy;
        this.matter = matter;
        this.gene = gene;
        if (Math.random() > 0.95)
            this.gene += 1;
    }

    abstract getColor():number[];

    setPosition(x: number, y: number):void {
        if (this.spawned)
            this.world.removeBeing(this.x, this.y);

        this.x = this.world.normalizeX(x);
        this.y = this.world.normalizeY(y);
        this.world.createBeing(this.x, this.y, this);

        this.spawned = true;
    }

    getTotalEnergy():number {
        return this.energy + this.matter;
    }

    tick():boolean {
        if (tick == this.lastTick)
            return false;

        this.lastTick = tick;

        this.metabolism();
        return true;
    }

    abstract metabolism(): void;

    checkDeath():boolean {
        if (this.energy <= 0 || this.matter <= 0 || this.energy > 2000/*boi, stop.*/)
        {
            this.world.removeBeing(this.x, this.y);
            this.world.changeMA(this.x, this.y, this.matter);
            this.world.changeLE(this.x, this.y, this.energy);
            return true;
        }

        return false;
    }
}

class RainbowBeing extends Being {
    private frequency: number = 0.01;
    private starttick: number = 0;

    private movementDirections = [
        [0, -1],
        [-1, 0],
        [0, 1],
        [1, 0],
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1]
    ];

    getColor():number[]{
        var r = (Math.sin((tick-this.starttick) * this.frequency) + 1) * 128 + 16;
        var g = (Math.sin((tick-this.starttick) * this.frequency) + 1) * 128 + 16;
        var b = (Math.cos((tick-this.starttick) * this.frequency) + 1) * 196 + 16;
        return [r * (0.2 + this.matter / 800), g * (0.2 + this.matter / 800), b * (0.2 + this.matter / 800)];
    }

    constructor(world: World, gene: number = 0, starttick: number = 0, energy: number = 50, matter: number = 10) {
        super(world, gene, energy, matter);
        this.starttick = starttick;
    }

    metabolism():void {
        if (this.energy > 40 || this.matter < 4)
        {
            this.energy -= 1;
            this.matter += 1;
        }
        else if (this.energy < 10 && this.matter > 10)
        {
            this.matter-= 6;
            this.energy+= 6;
        }

        if (this.checkDeath())
            return;

        if (this.energy > 100 && this.matter > 175 && !this.world.getBeing(this.x, this.y+1) && !this.world.getBeing(this.x, this.y-1) && !this.world.getBeing(this.x-1, this.y) && !this.world.getBeing(this.x+1, this.y))
        {
            this.frequency += 0.05;
            this.energy -= 75;
            this.matter -= 150;
            this.world.changeHE(this.x, this.y, 25);
            new RainbowBeing(this.world, this.gene, tick, 25, 25).setPosition(this.x, this.y+1);
            new RainbowBeing(this.world, this.gene, tick, 25, 25).setPosition(this.x, this.y-1);
            new RainbowBeing(this.world, this.gene, tick, 25, 25).setPosition(this.x+1, this.y);
            new RainbowBeing(this.world, this.gene, tick, 25, 25).setPosition(this.x-1, this.y);
            return;
        }

        this.energy -= 2;
        this.world.changeHE(this.x, this.y, 2);

        if (this.gene % 2 == 0 && this.world.getLE(this.x, this.y) > 50)
        {
            this.feed();
            return;
        }

        for (var i = 0; i < this.movementDirections.length; i++)
        {
            var dir = this.movementDirections[(this.gene + i) % this.movementDirections.length];
            if (this.tryMovement(dir[0], dir[1]))
                return;
        }

        this.feed();
    }

    feed():void {
        var collectedLE = Math.min(this.world.getLE(this.x, this.y), 15);
        this.energy += collectedLE / 2;
        this.matter += collectedLE / 2;
        this.world.changeLE(this.x, this.y, -collectedLE);
    }

    tryMovement(dx: number, dy: number):boolean {
        if (this.world.getLE(this.x + dx, this.y + dy) >= this.world.getLE(this.x, this.y) && this.energy < 80 && !this.world.getBeing(this.x + dx, this.y + dy))
        {
            this.matter -= 2;
            this.world.changeMA(this.x + dy, this.y + dx, 1);
            this.world.changeMA(this.x - dy, this.y - dx, 1);
            this.setPosition(this.x + dx, this.y + dy);
            return true;
        }

        return false;
    }
}

class GreenBeing extends Being {
    private wellbeing: number = 255;

    private movementDirections = [
        [1, 1],
        [-1, 1],
        [-1, 1],
        [1, -1]
    ];

    getColor():number[] {
        return [this.wellbeing * 0.3, 0, (255 - this.wellbeing) * 0.3];
    }

    metabolism():void {
        if (this.energy > 30)
        {
            this.energy -= 3;
            this.matter += 3;
            if (this.wellbeing < 255)
                this.wellbeing += 10;
        }
        else if (this.energy < 20 && this.matter > 5)
        {
            this.matter-= 3;
            this.energy+= 3;
            this.wellbeing = Math.max(64, this.wellbeing - 10);
        }

        if (this.energy > 50)
        {
            if (this.world.getBeing(this.x + 1, this.y + 1) instanceof GreenBeing && this.tryCreateBeing(1, 0))
                return;
            if (this.world.getBeing(this.x - 1, this.y + 1) instanceof GreenBeing && this.tryCreateBeing(-1, 0))
                return;
            if (this.world.getBeing(this.x - 1, this.y - 1) instanceof GreenBeing && this.tryCreateBeing(0, -1))
                return;
            if (this.world.getBeing(this.x + 1, this.y - 1) instanceof GreenBeing && this.tryCreateBeing(0, 1))
                return;
        }

        this.energy -= 1.8;
        this.world.changeMA(this.x, this.y, 1.8);
        
        if (this.checkDeath())
            return;

        for (var i = 0; i < 3; i++)
        {
            var dir = this.movementDirections[(this.gene + i) % 4];
            if (this.tryMovement(dir[0], dir[1]))
                return;
        }

        this.feed();
    }

    feed():void {
        var collectedHE = Math.min(this.world.getHE(this.x, this.y), 8);
        this.energy += collectedHE;
        this.world.changeHE(this.x, this.y, -collectedHE);
    }

    tryMovement(dx: number, dy: number):boolean {
        if (this.world.getHE(this.x + dx, this.y + dy) >= this.world.getHE(this.x, this.y) && this.energy < 30 && !this.world.getBeing(this.x + dx, this.y + dy))
        {
            this.energy -= 1;
            this.world.changeLE(this.x, this.y, 1);
            // this.world.changeLE(this.x + dx, this.y, 1);
            this.setPosition(this.x + dx, this.y + dy);
            return true;
        }

        return false;
    }

    tryCreateBeing(dx: number, dy: number):boolean {
        if (!this.world.getBeing(this.x + dx, this.y + dy))
        {
            this.energy /= 2;
            this.wellbeing += 128;

            new GreenBeing(this.world, this.gene, this.energy / 2, this.energy / 2).setPosition(this.x + dx, this.y + dy);
            return true;
        }

        return false;
    }
}

class GlowingBeing extends Being {

    private emissiveFactor: number = 0;

    private movementDirections = [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0]
    ];

    getColor():number[]{
        return [this.matter * 0.5, this.energy * 0.5, this.emissiveFactor * 4];
    }

    getTotalEnergy():number {
        return super.getTotalEnergy() + Math.ceil(this.emissiveFactor / 40);
    }

    metabolism():void {
        if (this.energy > 20)
        {
            this.energy -= 1;
            this.matter += 1;

            if (this.energy > 30)
            {
                this.emissiveFactor += 80;
                this.energy -= 2;
            }
        }
        else if (this.energy < 20 && this.matter > 5)
        {
            this.matter-= 3;
            this.energy+= 3;
        }

        if (this.emissiveFactor > 0)
        {
            if (--this.emissiveFactor % 40 == 0)
                this.world.changeHE(this.x, this.y, 1);
        }

        if (this.emissiveFactor > 450 && !this.world.getBeing(this.x-1, this.y) && !this.world.getBeing(this.x+1, this.y))
        {
            this.world.removeBeing(this.x, this.y);
            this.world.changeHE(this.x, this.y, Math.ceil(this.emissiveFactor / 40));
            new GlowingBeing(this.world, this.gene, this.energy / 2, this.matter / 2).setPosition(this.x-1, this.y);
            new GlowingBeing(this.world, this.gene, this.energy / 2, this.matter / 2).setPosition(this.x+1, this.y);
            return;
        }

        if (this.checkDeath())
        {
            this.world.changeHE(this.x, this.y, Math.ceil(this.emissiveFactor / 40));
            return;
        }

        this.energy -= 1;
        this.world.changeLE(this.x, this.y, 1);

        for (var i = 0; i < 3; i++)
        {
            var dir = this.movementDirections[(this.gene + i) % 4];
            if (this.tryMovement(dir[0], dir[1]))
                return;
        }

        var collectedMatter = Math.min(this.world.getMA(this.x, this.y), 10);
        this.energy += collectedMatter;
        this.world.changeMA(this.x, this.y, -collectedMatter);
    }

    tryMovement(dx: number, dy: number):boolean {
        if (this.world.getMA(this.x + dx, this.y + dy) >= this.world.getMA(this.x, this.y) && this.energy < 50 && !this.world.getBeing(this.x + dx, this.y + dy))
        {
            this.energy -= 2;
            this.world.changeLE(this.x + dy, this.y + dx, 1);
            this.world.changeLE(this.x - dy, this.y - dx, 1);
            this.setPosition(this.x + dx, this.y + dy);
            return true;
        }

        return false;
    }
}

class World {
    width: number;
    height: number;
    private lowEnergy: number[][];
    private highEnergy: number[][];
    private matter: number[][];
    private beings: Being[][];
    private beingColors: number[][][];

    constructor(width: number, height: number) {
        this.width = width;
        this.height = height;

        this.initArrays();

        this.fillEnergyEvenly();
        this.spawnBeingsRandomly();
    }

    getLE(x: number, y: number): number {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        return this.lowEnergy[x][y];
    }

    changeLE(x: number, y: number, value: number): void {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        this.lowEnergy[x][y] += value;
    }

    getHE(x: number, y: number): number {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        return this.highEnergy[x][y];
    }

    changeHE(x: number, y: number, value: number): void {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        this.highEnergy[x][y] += value;
    }

    getMA(x: number, y: number): number {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        return this.matter[x][y];
    }

    changeMA(x: number, y: number, value: number): void {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        this.matter[x][y] += value;
    }

    getBeing(x: number, y: number):Being {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        return this.beings[x][y];
    }

    createBeing(x: number, y: number, being: Being):void {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        if (this.beings[x][y] != null)
            throw "Can't create being to where one already exists (x: " + x + ", y: " + y + ")";

        this.beings[x][y] = being;
    }

    removeBeing(x: number, y:number):Being {
        x = this.normalizeX(x);
        y = this.normalizeY(y);
        var being = this.beings[x][y];
        if (this.beings[x][y] == null)
            throw "Can't remove being that doesn't exist (x: " + x + ", y: " + y + ")";

        this.beings[x][y] = null;

        return being;
    }

    normalizeX(x: number):number {
        return (x + this.width) % this.width;
    }

    normalizeY(y: number):number {
        return (y + this.height) % this.height;
    }

    initArrays()
    {
        this.lowEnergy = [];
        this.highEnergy = [];
        this.matter = [];

        this.beings = [];
        this.beingColors = [];

        for (var x = 0; x < this.width; x++)
        {
            this.lowEnergy[x] = [];
            this.highEnergy[x] = [];
            this.matter[x] = [];

            this.beings[x] = [];
            this.beingColors[x] = [];
            for (var y = 0; y < this.height; y++)
            {
                this.beingColors[x][y] = [0, 0, 0];
            }
        }
    }

    fillEnergyEvenly()
    {
        const value_LE = 50;
        const value_HE = 40;
        const value_MA = 50;

        for (var x = 0; x < this.width; x++)
        {
            for (var y = 0; y < this.height; y++)
            {
                this.lowEnergy[x][y] = value_LE;
                this.highEnergy[x][y] = value_HE;
                this.matter[x][y] = value_MA;
            }
        }
    }

    spawnBeingsRandomly()
    {
        var gene = () => Math.ceil(Math.random() * 1000);

        for (var x = 0; x < this.width; x++)
        {
            for (var y = 0; y < this.height; y++)
            {
                if (Math.random() < 0.015)
                    new GlowingBeing(this, gene(), 30, 30).setPosition(x, y);
                else if (Math.random() < 0.025)
                    new GreenBeing(this, gene(), 50, 100).setPosition(x, y);
                else if (Math.random() < 0.015)
                    new RainbowBeing(this, gene(), 30, 80).setPosition(x, y);
            }
        }
    }

    testString():string{ 
        return "This is a test string.";
    }

    statistics():string{
        var le: number = 0;
        var he: number = 0;
        var ma: number = 0;
        var beings: number = 0;
        var beingEnergy: number = 0;
        for (var x = 0; x < this.width; x++)
        {
            for (var y = 0; y < this.height; y++)
            {
                if (this.beings[x][y])
                {
                    beings++;
                    beingEnergy += this.beings[x][y].getTotalEnergy();
                }

                le += this.lowEnergy[x][y];
                he += this.highEnergy[x][y];
                ma += this.matter[x][y];
            }
        }

        return "Beings: " + beings + " with energy: " + beingEnergy + ", LE: " + le + ", HE: " + he + ", MA: " + ma + ", TOTAL: " + (le+he+ma+beingEnergy);
    }

    tick():void{
        for (var x = 0; x < this.width; x++)
        {
            for (var y = 0; y < this.height; y++)
            {
                if (this.beings[x][y])
                    this.beings[x][y].tick();
            }
        }
    }

    generateImage(id: ImageData):void{
        var pixels = id.data;

        for (var y = 0; y < this.height; y++)
        {
            for (var x = 0; x < this.width; x++)
            {
                var offset = (y * this.width + x) * 4; 
                pixels[offset + 0] = this.lowEnergy[x][y] * 0.5;
                pixels[offset + 1] = this.matter[x][y] * 0.5;
                pixels[offset + 2] = this.highEnergy[x][y] * 0.5;
                if (this.beings[x][y])
                {
                    var color = this.beings[x][y].getColor();
                    for (var k = 0; k < 3; k++)
                    {
                        pixels[offset + k] += color[k];
                        this.beingColors[x][y][k] = Math.max(this.beingColors[x][y][k], color[k]);
                    }
                }
                else
                {
                    for (var k = 0; k < 3; k++)
                        this.beingColors[x][y][k] = Math.min(255, this.beingColors[x][y][k] - 1);
                }
                for (var k = 0; k < 3; k++)
                    pixels[offset + k] += this.beingColors[x][y][k] * 0.3;
                pixels[offset + 3] = 255;
            }
        }
    }
}

function delay(milliseconds : number) {
    return new Promise(resolve => setTimeout( resolve, milliseconds));
}

var tick = 0;

jQuery(function(){
    var world =new World(window.innerWidth, window.innerHeight);
    var message = world.testString();
    $("#status")[0].innerHTML=message;

    var el = $("#world")[0] as HTMLCanvasElement;
    el.width = world.width;
    el.height = world.height;

    var ctx = el.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    var id = ctx.getImageData(0, 0, world.width, world.height);

    var updateFunc = function()
    {
        var message = world.statistics();
        $("#status")[0].innerHTML=message;
        world.generateImage(id);
        ctx.putImageData(id, 0, 0);
        
        world.tick();
        tick++;

        window.requestAnimationFrame(updateFunc);
    };
    window.requestAnimationFrame(updateFunc);
});
  