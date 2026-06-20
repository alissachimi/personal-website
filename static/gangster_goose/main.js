import MainScene from "./scenes/MainScene.js";
import BlackJackScene from "./scenes/BlackJackScene.js";
import TradingScene from "./scenes/TradingScene.js";
import RecapScene from "./scenes/RecapScene.js";
import EndScene from "./scenes/EndScene.js";
import SplashScreenScene from "./scenes/SplashScreenScene.js";

const config = {
    type: Phaser.AUTO,
    width: 1000,
    height: 600,
    backgroundColor: '#1d1d1d',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    parent: "game-container",
    scene: [SplashScreenScene, MainScene, BlackJackScene, TradingScene, RecapScene, EndScene]
};

new Phaser.Game(config);
