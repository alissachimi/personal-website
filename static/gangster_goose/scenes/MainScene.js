export default class MainScene extends Phaser.Scene {
    constructor() {
        super("MainScene");
    }

    preload() {
        this.load.spritesheet('goose', 'static/gangster_goose/assets/goose_sprite.png', {
            frameWidth: 800,
            frameHeight: 800
        });

        this.load.image('background_space', 'static/gangster_goose/assets/background.png');
        this.load.image('teleport', 'static/gangster_goose/assets/teleport_1.png');
        this.load.image('chest', 'static/gangster_goose/assets/chest.png');

        // ACCESSORIES
        this.load.image('glow', 'static/gangster_goose/assets/accessories/glow.png');
        this.load.image('lei', 'static/gangster_goose/assets/accessories/lei.png');
        this.load.image('bucket_hat', 'static/gangster_goose/assets/accessories/bucket_hat.png');

        this.load.audio('goose_action', 'static/gangster_goose/assets/honk_sfx.m4a');
        this.load.image('chest_open', 'static/gangster_goose/assets/chest_open.png');
        this.load.image('chest_glow', 'static/gangster_goose/assets/chest_glow.png');

        this.load.audio("main_music", "static/gangster_goose/assets/music/main_music.mp3");

        // sfx
        this.load.audio("chest_open_sound", "static/gangster_goose/assets/sfx/chest_unlocked.mp3");
        this.load.audio("chest_locked_sound", "static/gangster_goose/assets/sfx/chest_locked.mp3");
        this.load.audio("teleport_sound", "static/gangster_goose/assets/sfx/teleport.mp3");
    }

    create(data) {

        this.bgMusic = this.sound.add('main_music', {
            loop: true,
            volume: 0.3
        });

        this.bgMusic.play();
        this.events.on('shutdown', () => {
            this.bgMusic.stop();
        });

        this.chestOpenSound = this.sound.add("chest_open_sound", { volume: 0.6 });
        this.chestLockedSound = this.sound.add("chest_locked_sound", { volume: 0.6 });
        this.teleportSound = this.sound.add("teleport_sound", { volume: 0.6 });

        this.lastDirection = 'left';
        this.isMenuOpen = false;
        this.teleportTriggered = false;
        this.isPerformingAction = false;

        // Mobile: track target X for click/tap movement
        this.touchTargetX = null;

        // Persistent Data
        this.gameData = data?.gameData || {
            skillPoints: 0,
            accessoriesOwned: [],
            villagers: {
                pirate: { name: "Pirate", baseNiceness: 0.3, relationship: 0 },
                grandma: { name: "Grandma", baseNiceness: 0.7, relationship: 0 }
            }
        };

        this.hasWon = false;

        this.add.image(500, 300, 'background_space');

        this.teleport = this.add.image(100, 450, 'teleport').setScale(0.5);
        this.chest = this.add.image(850, 430, 'chest').setScale(0.35).setDepth(2);

        this.chestGlow = this.add.image(850, 430, 'chest_glow')
            .setScale(0.4)
            .setAlpha(0)
            .setDepth(this.chest.depth - 1);

        this.tweens.add({
            targets: this.chestGlow,
            scale: { from: 0.4, to: 0.43 },
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            duration: 1500
        });

        this.physics.add.existing(this.chest, true);
        this.chestLocked = false;

        this.anims.create({
            key: 'walkLeft',
            frames: [{ key: 'goose', frame: 0 }, { key: 'goose', frame: 2 }],
            frameRate: 6,
            repeat: -1
        });

        this.anims.create({
            key: 'walkRight',
            frames: [{ key: 'goose', frame: 1 }, { key: 'goose', frame: 3 }],
            frameRate: 6,
            repeat: -1
        });

        this.anims.create({
            key: 'actionLeft',
            frames: [{ key: 'goose', frame: 4 }],
            frameRate: 10,
            repeat: 0
        });

        this.anims.create({
            key: 'actionRight',
            frames: [{ key: 'goose', frame: 5 }],
            frameRate: 10,
            repeat: 0
        });

        this.gooseActionSound = this.sound.add('goose_action', { volume: 0.9 });

        this.goose = this.physics.add.sprite(400, 425, 'goose')
            .setCollideWorldBounds(true)
            .setScale(0.2);

        this.accessoryGroup = this.add.container(0, 0);
        this.renderAccessories();

        // ─── Keyboard Controls ───────────────────────────────────────────
        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () => this.performAction());

        // ─── Click / Tap to Move ─────────────────────────────────────────
        // Pointer down starts movement toward click/tap point
        this.input.on('pointerdown', (pointer) => {
            // Ignore if tapping on UI buttons (top panel area or action button)
            if (pointer.y < 140) return; // top UI panel
            if (this.isMenuOpen) return;

            this.touchTargetX = pointer.x;
        });

        this.input.on('pointermove', (pointer) => {
            if (!pointer.isDown) return;
            if (pointer.y < 140) return;
            if (this.isMenuOpen) return;

            this.touchTargetX = pointer.x;
        });

        this.input.on('pointerup', () => {
            this.touchTargetX = null;
        });

        // ─── On-Screen Action Button (mobile HONK) ───────────────────────
        this.createActionButton();

        this.createProgressUI();
        this.previousSkill = -1;
        this.updateSkillBar();
        this.updateAccessoriesBar();

        // ─── Info Button ─────────────────────────────────────────────────
        // Made larger and more tappable for mobile
        this.infoBtn = this.add.text(950, 15, "?", {
            font: "28px Arial",
            fill: "#ffffff",
            backgroundColor: "#333333",
            padding: { x: 14, y: 8 },
        }).setOrigin(0.5, 0).setDepth(400).setInteractive({ useHandCursor: true });

        this.infoBtn.on('pointerdown', () => this.showInfoMenu());

        // Info Menu Container (hidden initially)
        this.infoMenu = this.add.container(500, 300).setDepth(200).setVisible(false);

        const bg = this.add
            .rectangle(0, 0, 600, 420, 0x111111, 0.97)
            .setOrigin(0.5)
            .setStrokeStyle(4, 0xffffff);

        const closeBtn = this.add.text(270, -190, "✕", {
            font: "30px Arial",
            fill: "#ffffff",
            backgroundColor: "#444444",
            padding: { x: 12, y: 6 },
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        closeBtn.on('pointerdown', () => {
            this.infoMenu.setVisible(false);
        });

        const goalText = this.add.text(0, -155,
            "Goal: Choose Evil or Choose Good.\nGain max skill or max outfits to obtain gangster status",
            { font: "20px Arial", fill: "#ffffff", align: "center", wordWrap: { width: 560 } }
        ).setOrigin(0.5, 0);

        const skillText = this.add.text(0, -60,
            "A higher skill means a better chance of winning in fights against villagers.",
            { font: "20px Arial", fill: "#ffffff", align: "center", wordWrap: { width: 560 } }
        ).setOrigin(0.5, 0);

        const demoEvil = this.createDemoButton(-100, 110, "DEMO ONLY: Auto Evil", () => this.autoEvil());
        const demoGood = this.createDemoButton(100, 110, "DEMO ONLY: Auto Good", () => this.autoGood());

        this.infoMenu.add([bg, goalText, skillText, demoEvil, demoGood, closeBtn]);
    }

    // ─── On-Screen HONK Button ──────────────────────────────────────────────
    createActionButton() {
        const btnX = this.scale.width - 70;
        const btnY = this.scale.height - 70;
        const radius = 44;

        // Circle background
        this.actionBtnBg = this.add.graphics();
        this.actionBtnBg.setDepth(300).setScrollFactor(0);
        this.drawActionBtn(false);

        // Label
        this.actionBtnLabel = this.add.text(btnX, btnY, "HONK", {
            font: "bold 14px Arial",
            fill: "#ffffff",
            align: "center"
        }).setOrigin(0.5).setDepth(301).setScrollFactor(0);

        // Invisible hit area
        this.actionBtnHit = this.add.circle(btnX, btnY, radius, 0xffffff, 0)
            .setDepth(302).setScrollFactor(0)
            .setInteractive({ useHandCursor: true });

        this.actionBtnHit.on('pointerdown', () => {
            this.drawActionBtn(true);
            this.performAction();
        });
        this.actionBtnHit.on('pointerup', () => this.drawActionBtn(false));
        this.actionBtnHit.on('pointerout', () => this.drawActionBtn(false));
    }

    drawActionBtn(pressed) {
        const btnX = this.scale.width - 70;
        const btnY = this.scale.height - 70;
        this.actionBtnBg.clear();
        this.actionBtnBg.fillStyle(pressed ? 0xd4159e : 0xf216a3, 0.92);
        this.actionBtnBg.fillCircle(btnX, btnY, 44);
        this.actionBtnBg.lineStyle(3, 0xffffff, 0.7);
        this.actionBtnBg.strokeCircle(btnX, btnY, 44);
    }

    createDemoButton(x, y, label, callback) {
        const container = this.add.container(x, y);

        const buttonBg = this.add.rectangle(0, 0, 210, 55, 0x444444)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
                callback();
                this.infoMenu.setVisible(false);
            })
            .on('pointerover', () => buttonBg.setFillStyle(0x666666))
            .on('pointerout', () => buttonBg.setFillStyle(0x444444));

        const buttonText = this.add.text(0, 0, label, {
            font: "16px Arial",
            fill: "#ffffff",
            align: "center",
            wordWrap: { width: 190 }
        }).setOrigin(0.5);

        container.add([buttonBg, buttonText]);
        return container;
    }

    autoEvil() {
        this.gameData.skillPoints = 100;
        this.updateSkillBar();

        const popup = this.add.text(500, 500, "Skill maxed!", {
            fontSize: "28px",
            fill: "#ff4fd8",
            backgroundColor: "#000000",
            padding: { x: 20, y: 10 },
            align: "center"
        }).setOrigin(0.5).setDepth(300);

        this.tweens.add({
            targets: popup,
            alpha: 0,
            y: 470,
            duration: 4000,
            ease: "Cubic.easeOut",
            onComplete: () => popup.destroy()
        });
    }

    autoGood() {
        this.gameData.accessoriesOwned = ["lei", "bucket_hat", "glow"];
        this.updateAccessoriesBar();
        this.renderAccessories();

        const popup = this.add.text(500, 500, "Outfits maxed!", {
            fontSize: "28px",
            fill: "#02aebe",
            backgroundColor: "#000000",
            padding: { x: 20, y: 10 },
            align: "center"
        }).setOrigin(0.5).setDepth(300);

        this.tweens.add({
            targets: popup,
            alpha: 0,
            y: 470,
            duration: 4000,
            ease: "Cubic.easeOut",
            onComplete: () => popup.destroy()
        });
    }

    showInfoMenu() {
        this.infoMenu.setVisible(!this.infoMenu.visible);
    }

    createProgressUI() {
        const width = this.scale.width;
        const padding = 20;
        const panelHeight = 120;
        const panelY = 10;
        const barHeight = 20;
        const radius = 12;
        const barWidth = width - padding * 2 - 40;

        this.progressPanel = this.add.graphics();
        this.progressPanel.setScrollFactor(0).setDepth(100);
        this.progressPanel.fillStyle(0x2b2b2b, 0.95);
        this.progressPanel.lineStyle(3, 0xffffff, 0.8);
        this.progressPanel.strokeRoundedRect(padding, panelY, width - padding * 2, panelHeight, 20);
        this.progressPanel.fillRoundedRect(padding, panelY, width - padding * 2, panelHeight, 20);

        this.skillBarX = padding + 20;
        this.skillBarY = panelY + 45;
        this.skillBarMaxWidth = barWidth;

        this.skillText = this.add.text(this.skillBarX, panelY + 30, "Skill: 50 / 100", {
            fontSize: "18px",
            fill: "#ffffff",
            fontStyle: "bold"
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101);

        this.skillBarBg = this.add.graphics();
        this.skillBarBg.setScrollFactor(0).setDepth(101);
        this.skillBarBg.fillStyle(0x1a1a1a, 1);
        this.skillBarBg.fillRoundedRect(this.skillBarX, this.skillBarY, barWidth, barHeight, radius);

        this.skillBarFill = this.add.graphics();
        this.skillBarFill.setScrollFactor(0).setDepth(102);

        this.accessoryBarX = padding + 20;
        this.accessoryBarY = panelY + 95;
        this.accessoryBarMaxWidth = barWidth;

        this.accessoryText = this.add.text(this.accessoryBarX, panelY + 80, "Outfits: 0 / 2", {
            fontSize: "18px",
            fill: "#ffffff",
            fontStyle: "bold"
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101);

        this.accessoryBarBg = this.add.graphics();
        this.accessoryBarBg.setScrollFactor(0).setDepth(101);
        this.accessoryBarBg.fillStyle(0x1a1a1a, 1);
        this.accessoryBarBg.fillRoundedRect(this.accessoryBarX, this.accessoryBarY, barWidth, barHeight, radius);

        this.accessoryBarFill = this.add.graphics();
        this.accessoryBarFill.setScrollFactor(0).setDepth(102);

        this.previousSkill = -1;
        this.previousAccessoryCount = -1;
        this.currentBarWidth = 0;
        this.currentAccessoryWidth = 0;
    }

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
                this.skillBarFill.fillRoundedRect(this.skillBarX, this.skillBarY, value, 20, 12);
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
                this.accessoryBarFill.fillRoundedRect(this.accessoryBarX, this.accessoryBarY, value, 20, 12);
            }
        });
    }

    renderAccessories() {
        this.accessoryGroup.removeAll(true);

        this.gameData.accessoriesOwned.forEach(item => {
            const sprite = this.add.image(this.goose.x, this.goose.y, item).setScale(0.2);
            this.accessoryGroup.add(sprite);
        });
    }

    updateAccessoriesPosition() {
        this.accessoryGroup.iterate(child => {
            child.x = this.goose.x;
            child.y = this.goose.y;
            child.flipX = this.lastDirection === 'right';
        });
    }

    performAction() {
        if (this.isPerformingAction) return;

        this.isPerformingAction = true;
        const actionAnim = this.lastDirection === 'left' ? 'actionLeft' : 'actionRight';
        this.goose.play(actionAnim);
        this.gooseActionSound.play();

        this.time.delayedCall(300, () => {
            this.isPerformingAction = false;
        });
    }

    update() {
        const inTeleportZone = this.goose.x <= 125;

        if (inTeleportZone && !this.teleportTriggered) {
            this.openTeleportMenu();
            this.teleportTriggered = true;
            this.teleportSound.play();
        }

        if (!inTeleportZone) {
            this.teleportTriggered = false;
        }

        if (this.isMenuOpen) {
            this.goose.setVelocityX(0);
            return;
        }

        if (this.isPerformingAction) {
            this.goose.setVelocityX(0);
            this.updateAccessoriesPosition();
            return;
        }

        this.goose.setVelocityX(0);

        // ─── Keyboard movement (unchanged) ───────────────────────────────
        if (this.cursors.left.isDown) {
            this.goose.setVelocityX(-200);
            this.goose.play('walkLeft', true);
            this.lastDirection = 'left';
            this.touchTargetX = null; // cancel tap-move when key pressed
        }
        else if (this.cursors.right.isDown) {
            this.goose.setVelocityX(200);
            this.goose.play('walkRight', true);
            this.lastDirection = 'right';
            this.touchTargetX = null;
        }
        // ─── Click / Tap movement ─────────────────────────────────────────
        else if (this.touchTargetX !== null) {
            const dx = this.touchTargetX - this.goose.x;
            const deadzone = 8; // stop when close enough

            if (Math.abs(dx) > deadzone) {
                if (dx < 0) {
                    this.goose.setVelocityX(-200);
                    this.goose.play('walkLeft', true);
                    this.lastDirection = 'left';
                } else {
                    this.goose.setVelocityX(200);
                    this.goose.play('walkRight', true);
                    this.lastDirection = 'right';
                }
            } else {
                // Arrived — stop and clear target
                this.touchTargetX = null;
                this.goose.anims.stop();
            }
        }
        else {
            this.goose.anims.stop();
        }

        // ─── Win condition checks ─────────────────────────────────────────
        let winChance = 0.5 + (this.gameData.skillPoints * 0.01);
        winChance = Phaser.Math.Clamp(winChance, 0.05, 1);
        const percent = Math.floor(winChance * 100);
        const hasMaxSkill = percent >= 100;

        const allAccessories = ["lei", "bucket_hat", "glow"];
        const hasAllFits = allAccessories.every(acc => this.gameData.accessoriesOwned.includes(acc));

        if (hasMaxSkill || hasAllFits) {
            this.chestGlow.setAlpha(.4);
        }

        this.physics.overlap(this.goose, this.chest, () => {
            if (this.chestLocked || this.hasWon) return;

            if (hasMaxSkill) { this.triggerVictory("skill"); return; }
            if (hasAllFits) { this.triggerVictory("accessories"); return; }

            this.handleLockedChest();
        });

        this.updateAccessoriesPosition();
        this.updateSkillBar();
        this.updateAccessoriesBar();
    }

    triggerVictory(winType) {
        if (this.hasWon) return;
        this.hasWon = true;

        this.chestOpenSound.play();
        this.chest.setTexture('chest_open');

        this.tweens.add({
            targets: this.chest,
            scale: 0.4,
            duration: 200,
            yoyo: true,
            ease: "Back.Out"
        });

        const winText = this.add.text(
            this.scale.width / 2,
            this.scale.height / 2,
            "YOU WIN\nThe Goose Has Ascended",
            {
                fontSize: "42px",
                fill: "#ff4fd8",
                align: "center",
                backgroundColor: "#000000",
                padding: { x: 30, y: 20 }
            }
        ).setOrigin(0.5).setDepth(500).setScale(0);

        this.tweens.add({
            targets: winText,
            scale: 1,
            duration: 600,
            ease: "Back.Out"
        });

        this.time.delayedCall(2500, () => {
            this.scene.start("EndScene", {
                gameData: this.gameData,
                winType: winType
            });
        });
    }

    handleLockedChest() {
        this.chestLocked = true;
        this.chestLockedSound.play();

        this.tweens.add({
            targets: this.chest,
            x: this.chest.x + 8,
            yoyo: true,
            repeat: 3,
            duration: 80,
            ease: "Sine.easeInOut",
            onComplete: () => { this.chest.x = 850; }
        });

        const message = this.add.text(
            this.scale.width / 2,
            500,
            "Not enough swag: Missing outfits or skill;\n Teleport to Casino or the Village to improve.",
            {
                fontSize: "22px",
                fill: "#ff4fd8",
                backgroundColor: "#000000",
                align: "center",
                padding: { x: 20, y: 10 }
            }
        ).setOrigin(0.5).setDepth(200).setAlpha(1);

        this.time.delayedCall(4500, () => {
            this.tweens.add({
                targets: message,
                alpha: 0,
                y: 470,
                duration: 2800,
                ease: "Cubic.easeOut",
                onComplete: () => {
                    message.destroy();
                    this.chestLocked = false;
                }
            });
        });
    }

    // ─── Teleport Menu ────────────────────────────────────────────────────────
    // Fully replaced with tappable buttons instead of keyboard-only 1/2/ESC
    openTeleportMenu() {
        if (this.isMenuOpen) return;
        this.isMenuOpen = true;

        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;

        const bg = this.add.rectangle(cx, cy, 520, 360, 0x000000, 0.93)
            .setStrokeStyle(4, 0xffffff)
            .setDepth(300);

        const title = this.add.text(cx, cy - 130, "Teleport?", {
            fontSize: "32px",
            fill: "#ffffff",
            fontStyle: "bold"
        }).setOrigin(0.5).setDepth(301);

        // ── Casino Button ──
        const casinoBtn = this.add.rectangle(cx, cy - 40, 320, 65, 0x333333)
            .setDepth(301)
            .setInteractive({ useHandCursor: true })
            .on('pointerover', () => casinoBtn.setFillStyle(0x555555))
            .on('pointerout', () => casinoBtn.setFillStyle(0x333333))
            .on('pointerdown', () => {
                teleportMenu.destroy();
                this.scene.start("BlackJackScene", { gameData: this.gameData });
            });

        const casinoText = this.add.text(cx, cy - 40, "Casino", {
            fontSize: "26px",
            fill: "#ffffff"
        }).setOrigin(0.5).setDepth(302);

        // ── Village Button ──
        const villageBtn = this.add.rectangle(cx, cy + 45, 320, 65, 0x333333)
            .setDepth(301)
            .setInteractive({ useHandCursor: true })
            .on('pointerover', () => villageBtn.setFillStyle(0x555555))
            .on('pointerout', () => villageBtn.setFillStyle(0x333333))
            .on('pointerdown', () => {
                teleportMenu.destroy();
                this.scene.start("TradingScene", { gameData: this.gameData });
            });

        const villageText = this.add.text(cx, cy + 45, "Village", {
            fontSize: "26px",
            fill: "#ffffff"
        }).setOrigin(0.5).setDepth(302);

        // ── Close / Stay Button ──
        const closeBtn = this.add.rectangle(cx, cy + 130, 200, 50, 0x222222)
            .setDepth(301)
            .setInteractive({ useHandCursor: true })
            .on('pointerover', () => closeBtn.setFillStyle(0x444444))
            .on('pointerout', () => closeBtn.setFillStyle(0x222222))
            .on('pointerdown', () => {
                teleportMenu.destroy();
                this.isMenuOpen = false;
            });

        const closeText = this.add.text(cx, cy + 130, "Stay here", {
            fontSize: "20px",
            fill: "#cccccc"
        }).setOrigin(0.5).setDepth(302);

        // Also keep ESC key for desktop
        this.input.keyboard.once('keydown-ESC', () => {
            teleportMenu.destroy();
            this.isMenuOpen = false;
        });

        // Also keep 1/2 keys for desktop
        this.input.keyboard.once('keydown-ONE', () => {
            teleportMenu.destroy();
            this.scene.start("BlackJackScene", { gameData: this.gameData });
        });
        this.input.keyboard.once('keydown-TWO', () => {
            teleportMenu.destroy();
            this.scene.start("TradingScene", { gameData: this.gameData });
        });

        var teleportMenu = this.add.container(0, 0, [
            bg, title,
            casinoBtn, casinoText,
            villageBtn, villageText,
            closeBtn, closeText
        ]).setDepth(300);

        this.teleportMenu = teleportMenu;
    }
}