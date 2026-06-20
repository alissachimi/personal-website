export default class EndScene extends Phaser.Scene {
    constructor() {
        super("EndScene");
    }

    preload() {
        // Big gangster goose image
        this.load.image('gangster_goose', 'static/gangster_goose/assets/gangster_goose.png');

        // Play Again button
        this.load.image('btn_play_again', 'static/gangster_goose/assets/btn_play_again.png');

        this.load.image("recap_background", "static/gangster_goose/assets/recap_background.png");
        this.load.image("grandma", "static/gangster_goose/assets/grandma_happy_full.png");
        this.load.image("pirate", "static/gangster_goose/assets/pirate_happy_full.png");

        this.load.audio("evil_win_music", "static/gangster_goose/assets/music/evil_win_music.m4a");
        this.load.audio("good_win_music", "static/gangster_goose/assets/music/good_win_music.mp3");
        this.load.audio("btn_click", "static/gangster_goose/assets/sfx/button_click.mp3");
    }

    create(data) {

        const winType = data.winType;
        this.btnClickSound = this.sound.add("btn_click", { volume: 0.5 });

        this.add.image(500, 300, "recap_background")
            .setDisplaySize(1000, 600);

        const winText = this.add.text(
            150, 100,
            "YOU WIN!",
            {
                fontSize: "64px",
                fill: "#ff4fd8",
                fontStyle: "bold"
            }
        ).setOrigin(0, 0.5);

        const btn = this.add.image(200, 220, 'btn_play_again')
            .setOrigin(0, 0.5)
            .setScale(0.4)
            .setInteractive({ useHandCursor: true });

        btn.on("pointerdown", () => {
            this.btnClickSound.play();
            this.scene.start("MainScene", {
                gameData: {
                    skillPoints: 0,
                    accessoriesOwned: [],
                    villagers: {

                        pirate: {
                            name: "Pirate",
                            baseNiceness: 0.3,
                            relationship: 0
                        },
                        grandma: {
                            name: "Grandma",
                            baseNiceness: 0.7,
                            relationship: 0
                        }
                    }
                }
            });
        });

        this.add.image(750, 300, 'gangster_goose')
            .setScale(0.6)
            .setOrigin(0.5);

        // 🔥 ACCESSORY WIN → Show Villagers
        if (winType === "accessories") {

            // Start them slightly off screen
            const pirate = this.add.image(150, 650, 'pirate')
                .setScale(0.35)
                .setOrigin(0, 1);

            const grandma = this.add.image(260, 650, 'grandma')
                .setScale(0.35)
                .setOrigin(0, 1);

            // 🎉 Entrance animation (slide up)
            this.tweens.add({
                targets: [pirate, grandma],
                y: 520,
                duration: 600,
                ease: "Back.Out",
                onComplete: () => {

                    // 🔥 Continuous bounce loop
                    this.tweens.add({
                        targets: [pirate, grandma],
                        y: 500,
                        duration: 1000,
                        yoyo: true,
                        repeat: -1,
                        ease: "Sine.easeInOut"
                    });

                    // ✨ Slight scale pulse for liveliness
                    this.tweens.add({
                        targets: [pirate, grandma],
                        scale: 0.38,
                        duration: 2000,
                        yoyo: true,
                        repeat: -1,
                        ease: "Sine.easeInOut"
                    });
                }
            });
        }


        // 🔥 SKILL WIN → No villagers appear

        this.tweens.add({
            targets: [winText, btn],
            alpha: { from: 0, to: 1 },
            duration: 800,
            ease: "Power2"
        });

        this.sound.stopAll();

        const musicKey = winType === "accessories"
            ? 'good_win_music'
            : 'evil_win_music';

        this.bgMusic = this.sound.add(musicKey, {
            loop: true,
            volume: 0.6
        });

        this.bgMusic.play();

        this.events.on('shutdown', () => {
            this.bgMusic.stop();
        });

    }

}