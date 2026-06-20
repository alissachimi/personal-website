export default class TradingScene extends Phaser.Scene {
    constructor() {
        super("TradingScene");
    }

    preload() {
        this.load.video("enter_village", "static/gangster_goose/assets/village_teleport.mp4");

        this.load.image("villager_grandma", "static/gangster_goose/assets/villagers/grandma.png");
        this.load.image("villager_pirate", "static/gangster_goose/assets/villagers/pirate.png");
        this.load.image('village_background', 'static/gangster_goose/assets/village_background.png');
        this.load.image("btn_good", "static/gangster_goose/assets/btn_good.png");
        this.load.image('btn_evil', 'static/gangster_goose/assets/btn_evil.png');

        this.load.audio("village_music", "static/gangster_goose/assets/music/village_music.mp3");
        this.load.audio("btn_click", "static/gangster_goose/assets/sfx/button_click.mp3");
        this.load.audio("win_sound", "static/gangster_goose/assets/sfx/coins_win.mp3");
        this.load.audio("lose_sound", "static/gangster_goose/assets/sfx/lose_sound.mp3");

        this.load.audio("evil_honk", "static/gangster_goose/assets/sfx/evil_honk.m4a");
        this.load.audio("good_honk", "static/gangster_goose/assets/sfx/nice_honk.m4a");

        // Preload all possible cutscenes
        const villagers = ["grandma", "pirate"];
        const choices = ["good", "evil"];
        const moods = ["good", "evil"];

        villagers.forEach(v => {
            choices.forEach(c => {
                moods.forEach(m => {
                    const key = `${c}_goose_${m}_${v}`;
                    this.load.video(key, `static/gangster_goose/assets/cutscenes/${key}.mp4`);
                    console.log("Preloading cutscene:", key);
                });
            });
        });
    }

    create(data) {

        this.gameData = data.gameData;
        this.isUICreated = false;

        this.btnClickSound = this.sound.add("btn_click", { volume: 0.5 });

        const fadeScreen = this.add.rectangle(500, 300, 1000, 600, 0x000000, 1);
        fadeScreen.setDepth(100);

        const video = this.add.video(500, 300, "enter_village");
        video.setScale(0.56);
        video.play();

        this.tweens.add({
            targets: fadeScreen,
            alpha: 0,
            duration: 1000,
            ease: 'Power2.inOut'
        });

        video.on("complete", () => {
            this.tweens.add({
                targets: video,
                alpha: 0,
                duration: 1000,
                ease: 'Power2.inOut',
                onComplete: () => {
                    video.destroy();

                    const exitFade = this.add.rectangle(500, 300, 1000, 600, 0x000000, 0);
                    exitFade.setDepth(100);

                    this.tweens.add({
                        targets: exitFade,
                        alpha: 1,
                        duration: 500,
                        ease: 'Power2.inOut',
                        onComplete: () => {
                            this.tweens.add({
                                targets: exitFade,
                                alpha: 0,
                                duration: 500,
                                ease: 'Power2.inOut',
                                onComplete: () => {
                                    exitFade.destroy();
                                    this.startInteraction();
                                }
                            });
                        }
                    });
                }
            });
        });
    }

    createProgressUI() {

        const width = this.scale.width;
        const padding = 20;

        const panelHeight = 120;
        const panelY = 10;

        const barHeight = 20;
        const radius = 12;

        const barWidth = width - padding * 2 - 40;

        // =============================
        // SHARED BACKGROUND PANEL
        // =============================

        this.progressPanel = this.add.graphics();
        this.progressPanel.setScrollFactor(0).setDepth(100);

        this.progressPanel.fillStyle(0x2b2b2b, 0.95);
        this.progressPanel.lineStyle(3, 0xffffff, 0.8);

        this.progressPanel.strokeRoundedRect(
            padding,
            panelY,
            width - padding * 2,
            panelHeight,
            20
        );

        this.progressPanel.fillRoundedRect(
            padding,
            panelY,
            width - padding * 2,
            panelHeight,
            20
        );

        // =============================
        // SKILL BAR
        // =============================

        this.skillBarX = padding + 20;
        this.skillBarY = panelY + 45;
        this.skillBarMaxWidth = barWidth;

        this.skillText = this.add.text(
            this.skillBarX,
            panelY + 30,
            "Skill: 50 / 100",
            {
                fontSize: "18px",
                fill: "#ffffff",
                fontStyle: "bold"
            }
        ).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101);

        this.skillBarBg = this.add.graphics();
        this.skillBarBg.setScrollFactor(0).setDepth(101);
        this.skillBarBg.fillStyle(0x1a1a1a, 1);
        this.skillBarBg.fillRoundedRect(
            this.skillBarX,
            this.skillBarY,
            barWidth,
            barHeight,
            radius
        );

        this.skillBarFill = this.add.graphics();
        this.skillBarFill.setScrollFactor(0).setDepth(102);

        // =============================
        // ACCESSORY BAR
        // =============================

        this.accessoryBarX = padding + 20;
        this.accessoryBarY = panelY + 95;
        this.accessoryBarMaxWidth = barWidth;

        this.accessoryText = this.add.text(
            this.accessoryBarX,
            panelY + 80,
            "Outfits: 0 / 2",
            {
                fontSize: "18px",
                fill: "#ffffff",
                fontStyle: "bold"
            }
        ).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101);

        this.accessoryBarBg = this.add.graphics();
        this.accessoryBarBg.setScrollFactor(0).setDepth(101);
        this.accessoryBarBg.fillStyle(0x1a1a1a, 1);
        this.accessoryBarBg.fillRoundedRect(
            this.accessoryBarX,
            this.accessoryBarY,
            barWidth,
            barHeight,
            radius
        );

        this.accessoryBarFill = this.add.graphics();
        this.accessoryBarFill.setScrollFactor(0).setDepth(102);

        this.previousSkill = -1;
        this.previousAccessoryCount = -1;
        this.currentBarWidth = 0;
        this.currentAccessoryWidth = 0;
        this.isUICreated = true;
    }

    // update() {
    //     if (!this.isUICreated) return;
    //     this.updateSkillBar();
    //     this.updateAccessoriesBar();
    // } // DONT NEED TO UPDATE HERE!!!!!!!!!!!!

    updateSkillBar() {

        const skill = this.gameData.skillPoints;

        let winChance = 0.5 + (skill * 0.01);
        winChance = Phaser.Math.Clamp(winChance, 0.05, 1);

        const percent = Math.floor(winChance * 100);

        if (skill === this.previousSkill) return;
        this.previousSkill = skill;

        this.skillText.setText(`Skill: ${percent} / 100`);

        const targetWidth = this.skillBarMaxWidth * (percent / 100);

        this.tweens.addCounter({
            from: this.currentBarWidth,
            to: targetWidth,
            duration: 400,
            ease: "Sine.easeOut",
            onUpdate: tween => {

                const value = tween.getValue();
                this.currentBarWidth = value;

                this.skillBarFill.clear();
                this.skillBarFill.fillStyle(0xf216a3, 1);
                this.skillBarFill.fillRoundedRect(
                    this.skillBarX,
                    this.skillBarY,
                    value,
                    20,
                    12
                );
            }
        });
    }

    updateAccessoriesBar() {

        this.allAccessories = ["lei", "bucket_hat", "glow"];
        const totalAccessories = this.allAccessories.length;

        const owned = this.gameData.accessoriesOwned.length;

        if (owned === this.previousAccessoryCount) return;
        this.previousAccessoryCount = owned;

        this.accessoryText.setText(`Outfits: ${owned} / ${totalAccessories}`);

        const percent = owned / totalAccessories;
        if (percent === 0) {
            this.accessoryBarFill.clear();
            return;
        }
        const targetWidth = this.accessoryBarMaxWidth * percent;

        this.tweens.addCounter({
            from: this.currentAccessoryWidth,
            to: targetWidth,
            duration: 400,
            ease: "Sine.easeOut",
            onUpdate: tween => {

                const value = tween.getValue();
                this.currentAccessoryWidth = value;

                this.accessoryBarFill.clear();
                this.accessoryBarFill.fillStyle(0x02aebe, 1);
                this.accessoryBarFill.fillRoundedRect(
                    this.accessoryBarX,
                    this.accessoryBarY,
                    value,
                    20,
                    12
                );
            }
        });
    }

    startInteraction() {

        // Initialize progress UI
        this.createProgressUI();
        this.previousSkill = -1; // force first update
        this.updateSkillBar();
        this.updateAccessoriesBar();

        this.bgMusic = this.sound.add('village_music', {
            loop: true,
            volume: 0.1
        });

        this.bgMusic.play();
        // Stop music when scene shuts down
        this.events.on('shutdown', () => {
            this.bgMusic.stop();
        });


        const keys = Object.keys(this.gameData.villagers);
        this.villagerKey = Phaser.Utils.Array.GetRandom(keys);
        this.villager = this.gameData.villagers[this.villagerKey];

        this.calculateMood();
        
        this.add.image(500, 300, 'village_background');
        this.add.image(800, 450, 'goose').setScale(0.2);
        
        this.gameData.accessoriesOwned.forEach(item => {
            this.add.image(800, 450, item).setScale(0.2);
        });
        
        this.add.image(200, 400, "villager_" + this.villagerKey).setScale(0.5);

        this.add.text(50, 180, this.villager.name + "'s mood today:",
            { fontSize: "28px", fill: "#ffffff" });

        this.createMoodBar();
        this.createChoices();
    }

    calculateMood() {
        let chance = this.villager.baseNiceness +
            (this.villager.relationship * 0.1);

        chance = Phaser.Math.Clamp(chance, 0.05, 0.95);

        this.villager.moodToday =
            Math.random() < chance ? "good" : "evil";

        this.currentNiceProbability = chance;
    }

    createMoodBar() {

        this.add.rectangle(200, 240, 200, 20, 0x444444);

        let color = 0x00ff00;
        if (this.currentNiceProbability < 0.4) color = 0xff0000;
        else if (this.currentNiceProbability < 0.7) color = 0xffff00;

        this.add.rectangle(
            100,
            240,
            200 * this.currentNiceProbability,
            20,
            color
        ).setOrigin(0, 0.5);
    }

    createChoices() {

        // Goose position (match your startInteraction position)
        const gooseX = 800;
        const gooseY = 450;

        // Position buttons above goose
        const buttonY = gooseY - 170;

        const chooseText = this.add.text(
            gooseX,
            200,
            "Choose:",
            {
                fontSize: "28px",
                fill: "#ffffff",
                fontStyle: "bold"
            }
        )
        .setOrigin(0.5)
        .setDepth(200);

        chooseText.setScale(0);

        this.tweens.add({
            targets: chooseText,
            scale: 1,
            duration: 500,
            ease: "Back.Out"
        });

        this.tweens.add({
            targets: chooseText,
            scale: 1.08,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
            delay: 500
        });

        // GOOD BUTTON
        const goodBtn = this.add.image(gooseX - 80, buttonY, "btn_good")
            .setInteractive({ useHandCursor: true })
            .setScale(0.2);

        // EVIL BUTTON
        const evilBtn = this.add.image(gooseX + 80, buttonY, "btn_evil")
            .setInteractive({ useHandCursor: true })
            .setScale(0.2);

        // Optional hover effect
        goodBtn.on("pointerover", () => goodBtn.setScale(0.25));
        goodBtn.on("pointerout", () => goodBtn.setScale(0.2));

        evilBtn.on("pointerover", () => evilBtn.setScale(0.25));
        evilBtn.on("pointerout", () => evilBtn.setScale(0.2));

        // Click handlers
        // Click handlers
        goodBtn.on("pointerdown", () => {
            if (this.btnClickSound) this.btnClickSound.play();
            this.resolve("good");
        });

        evilBtn.on("pointerdown", () => {
            if (this.btnClickSound) this.btnClickSound.play();
            this.resolve("evil");
        });

    }

    resolve(choice) {

        let result = {};

        // =========================
        // RESULT LOGIC
        // =========================

        if (choice === "good" && this.villager.moodToday === "good") {

            const allAccessories = ["lei", "bucket_hat", "glow"];
            const unownedAccessories = allAccessories.filter(
                acc => !this.gameData.accessoriesOwned.includes(acc)
            );

            if (unownedAccessories.length > 0) {
                this.gameData.skillPoints -= 5;
                const reward = Phaser.Utils.Array.GetRandom(unownedAccessories);
                this.gameData.accessoriesOwned.push(reward);

                result = {
                    message: `${this.villager.name} was happy to see you!\n${this.villager.name} gifted you ${reward}.\n${reward} costs you 5 skill points, but it's worth it!`,
                    image: reward,
                    win: true
                };
            } else {
                this.gameData.skillPoints += 15;
                result = {
                    message: `Kindness wins! +15 skill points.`,
                    image: null,
                    win: true
                };
            }

            this.villager.relationship++;
        }
        else if (choice === "good" && this.villager.moodToday === "evil") {

            const lost = this.gameData.accessoriesOwned.pop();
            this.villager.relationship++;

            result = {
                message: `${this.villager.name} robbed you of ${lost || "nothing (you're already broke :o)"}!`,
                image: lost,
                win: false
            };
        }
        else if (choice === "evil" && this.villager.moodToday === "good") {

            this.gameData.skillPoints -= 10;

            result = {
                message: `You bullied them. -10 skill points.`,
                image: null,
                win: false
            };
        }
        else {

            let winChance = 0.5 + (this.gameData.skillPoints * 0.01);
            winChance = Phaser.Math.Clamp(winChance, 0.05, 0.95);

            if (Math.random() < winChance) {
                this.gameData.skillPoints += 20;
                result = {
                    message: "You won the fight! +20 skill points.",
                    image: null,
                    win: true
                };
            } else {
                this.gameData.accessoriesOwned = [];
                result = {
                    message: "You lost the fight. All accessories gone.",
                    image: null,
                    win: false
                };
            }

            this.villager.relationship -= 2;
        }

        // =========================
        // CUTSCENE
        // =========================

        const cutsceneKey = `${choice}_goose_${this.villager.moodToday}_${this.villagerKey}`;

        const fade = this.add.rectangle(500, 300, 1000, 600, 0x000000, 0);
        fade.setDepth(200);

        this.tweens.add({
            targets: fade,
            alpha: 1,
            duration: 500,
            onComplete: () => {

                const cutscene = this.add.video(500, 300, cutsceneKey);
                cutscene.setDepth(201);
                cutscene.setScale(0.56);
                cutscene.play();

                // =========================
                // HONK SYNC SYSTEM
                // =========================

                let honkPlayed = false;

                const honkChecker = this.time.addEvent({
                    delay: 100,
                    loop: true,
                    callback: () => {

                        if (honkPlayed || !cutscene.isPlaying()) return;

                        const currentTime = cutscene.getCurrentTime();

                        if (choice === "evil" && currentTime >= 14) {
                            honkPlayed = true;
                            this.sound.play("evil_honk", { volume: 20 });
                            honkChecker.remove();
                        }

                        if (choice === "good" && currentTime >= 14) {
                            honkPlayed = true;
                            this.sound.play("good_honk", { volume: 5 });
                            honkChecker.remove();
                        }
                    }
                });

                // =========================
                // SKIP BUTTON
                // =========================

                const skipBtn = this.add.text(800, 500, "SKIP >>", {
                    fontSize: "28px",
                    fill: "#ffffff",
                    backgroundColor: "#000000"
                })
                .setPadding(10)
                .setDepth(300)
                .setInteractive({ useHandCursor: true });

                let finished = false;

                const endCutscene = () => {
                    if (finished) return;
                    finished = true;

                    if (honkChecker) honkChecker.remove();

                    cutscene.stop();
                    cutscene.destroy();
                    skipBtn.destroy();

                    this.scene.start("RecapScene", {
                        gameData: this.gameData,
                        result: result
                    });
                };

                skipBtn.on("pointerdown", endCutscene);
                cutscene.on("complete", endCutscene);

                this.tweens.add({
                    targets: fade,
                    alpha: 0,
                    duration: 500
                });
            }
        });
    }


}
