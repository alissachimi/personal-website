export default class SplashScreenScene extends Phaser.Scene {
    constructor() {
        super("SplashScreenScene");
    }

    preload() {
        this.load.image("splash_bg", "static/gangster_goose/assets/splashscreen.png");
        this.load.image("btn_play", "static/gangster_goose/assets/btn_play.png");
        this.load.image("btn_directions", "static/gangster_goose/assets/btn_directions.png");
        this.load.image("directions_popup", "static/gangster_goose/assets/directions.png");

        this.load.audio("intro_music", "static/gangster_goose/assets/music/intro_music.mp3");
        this.load.audio("btn_click", "static/gangster_goose/assets/sfx/button_click.mp3");
    }

    create() {

        this.bgMusic = this.sound.add('intro_music', {
            loop: true,
            volume: 0.5
        });

        this.bgMusic.play();
        // Stop music when scene shuts down
        this.events.on('shutdown', () => {
            this.bgMusic.stop();
        });

        // --- Background ---
        this.add.image(500, 300, "splash_bg")
            .setDisplaySize(1000, 600);

        this.btnClickSound = this.sound.add("btn_click", { volume: 0.7 });

        // --- PLAY Button ---
        const playBtn = this.add.image(120, 500, "btn_play")
            .setOrigin(0, .5)
            .setInteractive({ useHandCursor: true })
            .setScale(0.3);

        // --- DIRECTIONS Button ---
        const directionsBtn = this.add.image(330, 500, "btn_directions")
            .setOrigin(0, .5)
            .setInteractive({ useHandCursor: true })
            .setScale(0.3);

        // --- Hover Effects ---
        [playBtn, directionsBtn].forEach(btn => {
            btn.on("pointerover", () => btn.setScale(0.35));
            btn.on("pointerout", () => btn.setScale(0.3));
        });

        // --- Play Click ---
        playBtn.on("pointerdown", () => {
            this.btnClickSound.play();
            this.cameras.main.fadeOut(500, 0, 0, 0);

            this.time.delayedCall(500, () => {
                this.scene.start("MainScene");
            });
        });

        // --- Directions Popup ---
        directionsBtn.on("pointerdown", (pointer, localX, localY, event) => {
            this.btnClickSound.play();
            event.stopPropagation(); // prevent instant close bug

            if (this.directionsOpen) return;
            this.directionsOpen = true;

            // Optional dark overlay (recommended)
            const overlay = this.add.rectangle(500, 300, 1000, 600, 0x000000, 0.6)
                .setDepth(9)
                .setInteractive();

            const popup = this.add.image(500, 300, "directions_popup")
                .setScale(1)
                .setDepth(10);

            // ---- X Close Button ----
            const closeBtn = this.add.text(750, 90, "X", {
                fontSize: "28px",
                fill: "#ffffff",
                fontStyle: "bold"
            })
            .setOrigin(0.5)
            .setDepth(11)
            .setInteractive({ useHandCursor: true });

            // Hover effect for X
            closeBtn.on("pointerover", () => closeBtn.setStyle({ fill: "#ff0000" }));
            closeBtn.on("pointerout", () => closeBtn.setStyle({ fill: "#ffffff" }));

            // Close logic
            closeBtn.on("pointerdown", (pointer, localX, localY, event) => {
                event.stopPropagation();

                overlay.destroy();
                popup.destroy();
                closeBtn.destroy();

                this.directionsOpen = false;
            });
        });
    }
}
