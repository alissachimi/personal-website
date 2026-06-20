export default class RecapScene extends Phaser.Scene {
    constructor() {
        super("RecapScene");
    }

    preload() {
        // Load return button
        this.load.image("btn_return", "static/gangster_goose/assets/btn_return.png");
        this.load.image("recap_background", "static/gangster_goose/assets/recap_background.png");

        // Preload all possible accessory frames dynamically if you know the list
        const accessories = ["lei", "bucket_hat", "glow"]; // add all possible accessory names
        accessories.forEach(acc => {
            //this.load.image(`${acc}_frame`, `static/gangster_goose/assets/${acc}_frame.png`);
            this.load.image(`${acc}_frame`, `static/gangster_goose/assets/${acc}_frame.png`);
        });

        this.load.audio("btn_click", "static/gangster_goose/assets/sfx/button_click.mp3");
        this.load.audio("win_sound", "static/gangster_goose/assets/sfx/coins_win.mp3");
        this.load.audio("lose_sound", "static/gangster_goose/assets/sfx/lose_sound.mp3");
    }

    create(data) {
        // --- Background ---
        this.add.image(500, 300, "recap_background").setDisplaySize(1000, 600);

        this.btnClickSound = this.sound.add("btn_click", { volume: 0.5 });
        this.winSound = this.sound.add("win_sound", {
            volume: 0.5
        });
        this.loseSound = this.sound.add("lose_sound", {
            volume: 0.5
        });

        if (data.result.win) {
            this.winSound.play();
        } else {
            this.loseSound.play();
        }

        // --- Message Text on the Left ---
        this.add.text(100, 200, data.result.message, {
            fontSize: "28px",
            fill: "#ffffff",
            wordWrap: { width: 400 }
        });

        // --- Accessory on the Right ---
        if (data.result.image) {
            const accessoryName = data.result.image; // e.g., "lei" or "bucket_hat"
            
            // Frame dynamically based on accessory
            this.add.image(750, 300, `${accessoryName}_frame`).setScale(0.7);
        }

        // --- Return Button ---
        const returnBtn = this.add.image(500, 500, "btn_return")
            .setScale(0.2)
            .setInteractive({ useHandCursor: true });

        // Hover effect
        returnBtn.on("pointerover", () => returnBtn.setScale(0.25));
        returnBtn.on("pointerout", () => returnBtn.setScale(0.2));

        // Click action
        returnBtn.on("pointerdown", () => {
            this.btnClickSound.play();
            this.scene.start("MainScene", {
                gameData: data.gameData
            });
        });
    }
}
