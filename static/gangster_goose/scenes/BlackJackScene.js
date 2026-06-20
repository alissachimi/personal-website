export default class BlackJackScene extends Phaser.Scene {
    constructor() {
        super("BlackJackScene");
    }

    preload() {
        const suits = ['H', 'D', 'S', 'C'];
        const values = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
        for (let suit of suits) {
            for (let value of values) {
                this.load.image(`${value} ${suit}`, `static/gangster_goose/assets/cards/${value} ${suit}.png`);
            }
        }

        this.load.image("playerGoose", "static/gangster_goose/assets/playerGoose.png");
        this.load.image("dealerGoose", "static/gangster_goose/assets/dealerGoose.png");
        this.load.image('casino_background', 'static/gangster_goose/assets/casino_background.png');
        this.load.image('blackjack_sign', 'static/gangster_goose/assets/blackjack_sign.png');
        this.load.image('btn_exit', 'static/gangster_goose/assets/btn_exit.png');

        this.load.video("casino_teleport", "static/gangster_goose/assets/casino_teleport.mp4");
        this.load.audio("casino_music", "static/gangster_goose/assets/music/casino_music.mp3");

        this.load.audio("card_deal", "static/gangster_goose/assets/sfx/card_dealt.m4a");
        this.load.audio("quantam_shift_sound", "static/gangster_goose/assets/sfx/quantam_shift.m4a");
        this.load.audio("win_sound", "static/gangster_goose/assets/sfx/coins_win.mp3");
        this.load.audio("lose_sound", "static/gangster_goose/assets/sfx/lose_sound.mp3");

        this.load.audio("btn_click", "static/gangster_goose/assets/sfx/button_click.mp3");
        this.load.image("blackjack_directions", "static/gangster_goose/assets/blackjack_directions.png");
    }

    create(data) {

        this.gameData = data?.gameData || { skillPoints: 0 };
        this.sessionPoints = data?.sessionPoints || 0;
        this.roundMultiplier = 1;

        this.skipIntro = data?.skipIntro || false;

        this.quantamShiftSound = this.sound.add("quantam_shift_sound", {
            volume: 0.5
        });
        this.winSound = this.sound.add("win_sound", {
            volume: 0.5
        });
        this.loseSound = this.sound.add("lose_sound", {
            volume: 0.5
        });

        this.btnClickSound = this.sound.add("btn_click", { volume: 0.5 });

        if (this.skipIntro) {
            this.initBlackjackTable();
        } else {
            this.playCasinoIntro();
        }

    }

    playCasinoIntro() {

        // Black screen
        const fadeScreen = this.add.rectangle(500, 300, 1000, 600, 0x000000, 1);
        fadeScreen.setDepth(100);

        // Video
        const video = this.add.video(500, 300, "casino_teleport");
        video.setScale(0.6);
        video.play();

        // Fade in from black
        this.tweens.add({
            targets: fadeScreen,
            alpha: 0,
            duration: 200,
            ease: 'Power2.inOut'
        });

        // When video finishes
        video.on("complete", () => {

            // Fade video out
            this.tweens.add({
                targets: video,
                alpha: 0,
                duration: 200,
                ease: 'Power2.inOut',
                onComplete: () => {

                    video.destroy();

                    const exitFade = this.add.rectangle(500, 300, 1000, 600, 0x000000, 0);
                    exitFade.setDepth(100);

                    // Quick fade to black
                    this.tweens.add({
                        targets: exitFade,
                        alpha: 1,
                        duration: 400,
                        ease: 'Power2.inOut',
                        onComplete: () => {

                            // Fade into blackjack table
                            this.tweens.add({
                                targets: exitFade,
                                alpha: 0,
                                duration: 600,
                                ease: 'Power2.inOut',
                                onComplete: () => {
                                    exitFade.destroy();
                                    this.initBlackjackTable();
                                    this.showDirectionsOverlay();   // ✅ ONLY FIRST ENTRY
                                }
                            });
                        }
                    });
                }
            });
        });
    }

    initBlackjackTable() {

        this.bgMusic = this.sound.add('casino_music', {
            loop: true,
            volume: 0.05
        });

        this.bgMusic.play();
        // Stop music when scene shuts down
        this.events.on('shutdown', () => {
            this.bgMusic.stop();
        });

        this.cardDealSound = this.sound.add("card_deal", {
            volume: 1.5
        });


        this.add.image(500, 300, 'casino_background');

        // --- Hands & Deck ---
        this.playerHand = [];
        this.dealerHand = [];
        this.deck = this.createDeck();
        Phaser.Utils.Array.Shuffle(this.deck);

        this.isPlayerDealer = false;
        this.gameOver = false;
        this.cpuPlaying = false;

        // --- Title ---
        this.add.image(500, 40, 'blackjack_sign').setScale(0.7);

        // --- Player & Dealer Sprites ---
        this.dealerGoose = this.add.sprite(200, 180, "dealerGoose").setScale(0.4);
        this.playerGoose = this.add.sprite(200, 420, "playerGoose").setScale(0.4);

        this.dealerText = this.add.text(155, 105, "Dealer", { fontSize: "24px", fill: "#ffffff" });
        this.playerText = this.add.text(155, 345, "Player", { fontSize: "24px", fill: "#ffffff" });

        this.resultText = this.add.text(800, 300, "", {
            fontSize: "28px",
            fill: "#ffff00",
            wordWrap: { width: 300 }
        }).setOrigin(0.5);

        this.sessionText = this.add.text(780, 50,
            "Skill Earned: " + this.sessionPoints,
            { fontSize: "20px", fill: "#ffff00" }
        ).setOrigin(0, 0.5);

        this.dealAgainBtn = this.createTopButton(700, 80, "Deal Again", () => this.restartRound());

        this.exitBtn = this.add.image(890, 95, "btn_exit")
            .setScale(.14)
            .setInteractive();

        this.exitBtn.on("pointerover", () => this.exitBtn.setScale(0.16));
        this.exitBtn.on("pointerout", () => this.exitBtn.setScale(0.14));
        this.exitBtn.on("pointerdown", () => {
            this.btnClickSound.play();  // Play click sound
            this.exitToHome();          // Then perform the action
        });

        this.dealAgainBtn.setVisible(false);
        this.exitBtn.setVisible(false);

        this.dealInitialCards();
        this.createButtons();
    }

    showDirectionsOverlay() {

        // Dark blocker background
        this.directionsOverlay = this.add.rectangle(500, 300, 1000, 600, 0x000000, 0.75)
            .setDepth(500)
            .setInteractive(); // blocks clicks behind

        // Directions image
        this.directionsImage = this.add.image(500, 300, "blackjack_directions")
            .setDepth(501)
            .setScale(0.5);

        // Text X close button
        this.closeDirectionsX = this.add.text(750, 80, "X", {
            fontSize: "25px",
            fill: "#ffffff",
            fontStyle: "bold"
        })
        .setDepth(502)
        .setInteractive();

        this.closeDirectionsX.on("pointerover", () => {
            this.closeDirectionsX.setStyle({ fill: "#ff0000" });
        });

        this.closeDirectionsX.on("pointerout", () => {
            this.closeDirectionsX.setStyle({ fill: "#ffffff" });
        });

        this.closeDirectionsX.on("pointerdown", () => {
            this.btnClickSound.play();
            this.hideDirectionsOverlay();
        });
    }

    hideDirectionsOverlay() {

        this.directionsOverlay.destroy();
        this.directionsImage.destroy();
        this.closeDirectionsX.destroy();
    }



    createDeck() {
        const suits = ['H', 'D', 'S', 'C'];
        const values = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
        let deck = [];
        for (let suit of suits) {
            for (let value of values) {
                deck.push(`${value} ${suit}`);
            }
        }
        return deck;
    }

    // --- Deal cards with fan spread ---
    dealCard(hand, y, isPlayer = true) {
        const card = this.deck.pop();
        hand.push(card);

        // 🔊 PLAY DEAL SOUND
        this.cardDealSound.play();

        // Start right next to the goose, then spread to the right
        const startX = 350 + (hand.length - 1) * 90; 

        // Start offscreen vertically for animation
        const startY = y < 300 ? -100 : 600;

        const cardSprite = this.add.sprite(startX, startY, card).setScale(0.05);

        this.tweens.add({
            targets: cardSprite,
            x: startX,
            y: y,
            duration: 500,
            ease: "Power2"
        });

        return card;
    }


    dealInitialCards() {
        this.dealCard(this.playerHand, 420, true); 
        this.dealCard(this.dealerHand, 180, false); 
        this.dealCard(this.playerHand, 420, true);
        this.dealCard(this.dealerHand, 180, false);
    }

    getHandValue(hand) {
        let value = 0;
        let aces = 0;
        for (let card of hand) {
            let v = card.split(' ')[0];
            if (['J','Q','K'].includes(v)) value += 10;
            else if (v === 'A') { value += 11; aces++; }
            else value += parseInt(v);
        }
        while (value > 21 && aces > 0) { value -= 10; aces--; }
        return value;
    }

    createButtons() {
        this.hitBtn = this.createButton(200, 540, "Hit", () => this.hit());
        this.standBtn = this.createButton(320, 540, "Stand", () => this.stand());
        this.doubleBtn = this.createButton(440, 540, "Double", () => this.double());
        this.quantumBtn = this.createButton(680, 540, "Become Dealer", () => this.becomeDealer());
    }

    createButton(x, y, label, callback) {
        const btn = this.add.text(x, y, label, { fontSize: "22px", backgroundColor: "#333", padding: { x: 10, y: 5 } }).setInteractive();
        btn.on("pointerdown", callback);
        return btn;
    }

    createTopButton(x, y, label, callback) {
        const btn = this.add.text(x, y, label, { fontSize: "20px", backgroundColor: "#222", padding: { x: 8, y: 5 }, fill: "#ffffff" }).setInteractive();
        btn.on("pointerdown", callback);
        return btn;
    }

    hit() {
        if (this.gameOver) return;
        this.dealCard(this.playerHand, 420);
        if (this.getHandValue(this.playerHand) > 21) this.endGame("Bust! You lose.", -1);
    }

    stand() {
        if (this.gameOver) return;
        if (this.isPlayerDealer) this.cpuTurnAsPlayer();
        else this.playDealerTurn();
    }

    double() {
        if (this.gameOver) return;

        this.roundMultiplier = 2;  // 🔥 double active
        this.dealCard(this.playerHand, 420);

        if (this.getHandValue(this.playerHand) > 21) {
            this.determineWinner();
        } else {
            this.stand();
        }
    }

    becomeDealer() {
        if (this.gameOver || this.isPlayerDealer) return;
        this.isPlayerDealer = true;
        this.resultText.setText("Quantum Shift: You are now the Dealer!");
        this.quantamShiftSound.play();
        this.tweens.add({ targets: this.playerGoose, y: 180, duration: 600, ease: "Power2" });
        this.tweens.add({ targets: this.dealerGoose, y: 420, duration: 600, ease: "Power2" });
        this.time.delayedCall(4000, () => { this.cpuPlaying = true; this.cpuTurnAsPlayer(); });
    }

    cpuTurnAsPlayer() {
        if (!this.cpuPlaying) return;

        const hand = this.playerHand;
        const val = this.getHandValue(hand);
        const dealerVal = this.getHandValue(this.dealerHand);

        let decision;

        // 🔥 NEW RULE: If CPU is losing, it MUST hit
        if (val < dealerVal && val < 21) {
            decision = "hit";
        } else {

            // --- Basic Strategy ---
            if (val >= 17) decision = 'stand';
            else if (val >= 13 && val <= 16 && dealerVal >= 2 && dealerVal <= 6) decision = 'stand';
            else if (val === 12 && dealerVal >= 4 && dealerVal <= 6) decision = 'stand';
            else decision = 'hit';

            // 90% correct play
            if (Math.random() > 0.9) {
                decision = (decision === 'hit') ? 'stand' : 'hit';
            }
        }

        if (decision === 'hit') {

            this.resultText.setText("CPU hits...");

            this.dealCard(hand, 420, true);

            this.time.delayedCall(700, () => {

                if (this.getHandValue(hand) > 21) {
                    this.endGame("CPU busts as Player! Dealer wins.", 1);
                } else {
                    this.cpuTurnAsPlayer();
                }

            });

        } else {

            this.resultText.setText("CPU stands as Player");

            this.time.delayedCall(700, () => {
                this.cpuPlaying = false;
                this.playDealerTurn();
            });
        }
    }



    playDealerTurn() {
        this.disableButtons();

        const dealerEvent = this.time.addEvent({
            delay: 800,
            loop: true,
            callback: () => {
                const val = this.getHandValue(this.dealerHand);

                if (val < 17) {
                    this.dealCard(this.dealerHand, 180);
                } else {
                    dealerEvent.remove();        // 🔥 STOP LOOP
                    this.determineWinner();      // run once
                }
            }
        });
    }

    determineWinner() {
        if (this.gameOver) return;

        const p = this.getHandValue(this.playerHand);
        const d = this.getHandValue(this.dealerHand);

        let message = "";
        let points = 0;

        if (!this.isPlayerDealer) {
            // 🔹 NORMAL GAME
            if (p > 21) {
                message = "Bust! You lose.";
                points = -1;
            } else if (d > 21) {
                message = "Dealer Busts! You win!";
                points = +1;
            } else if (p > d) {
                message = "You win!";
                points = +1;
            } else if (p < d) {
                message = "You lose!";
                points = -1;
            } else {
                message = "Push!";
                points = 0;
            }

        } else {
            // 🔹 QUANTUM MODE (YOU ARE DEALER)
            if (p > 21) {
                message = "Player Busts! You win as Dealer!";
                points = +1;
            } else if (d > 21) {
                message = "Dealer Busts! You lose as Dealer!";
                points = -1;
            } else if (d > p) {
                message = "You win as Dealer!";
                points = +1;
            } else if (d < p) {
                message = "You lose as Dealer!";
                points = -1;
            } else {
                message = "Push!";
                points = 0;
            }
        }

        points *= this.roundMultiplier;
        this.endGame(message, points);
    }

    disableButtons() {
        [this.hitBtn, this.standBtn, this.doubleBtn,  this.quantumBtn].forEach(btn => btn.disableInteractive());
    }

    endGame(message, points = 0) {
        if (this.gameOver) return;
        this.gameOver = true;

        const newPoints = this.gameData.skillPoints + points;
        this.gameData.skillPoints = newPoints;

        this.resultText.setText(`${message}\nPoints: ${points >= 0 ? "+" : ""}${points}`);

        if (points > 0) {
            this.winSound.play();
        } else if (points < 0) {
            this.loseSound.play();
        }

        this.sessionPoints += points;
        this.sessionText.setText("Skill Earned: " + this.sessionPoints);

        this.dealAgainBtn.setVisible(true);
        this.exitBtn.setVisible(true);
    }


    restartRound() {
        this.scene.restart({ 
            gameData: this.gameData,
            sessionPoints: this.sessionPoints,
            skipIntro: true   // 🔥 tells scene not to replay video
        });

    }

    exitToHome() {
        this.scene.start("RecapScene", {
            gameData: this.gameData,
            result: {
                message: `You earned a total of ${this.sessionPoints} points this session!`,
                points: this.sessionPoints,
                image: null,
                win: this.sessionPoints > 0
            }
        });
    }

}
