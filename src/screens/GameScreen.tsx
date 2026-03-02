import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, View, Vibration } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Orbitron_500Medium,
  Orbitron_700Bold,
  Orbitron_900Black,
  useFonts,
} from '@expo-google-fonts/orbitron';
import {
  HIGH_SCORE_KEY,
  PLAYER_MAX_X,
  PLAYER_MIN_X,
  PLAYER_SIZE,
  PLAYER_START_X,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  SPLASH_VOLUME,
} from '../game/config';
import {
  clamp,
  createDemoState,
  createGameState,
  createStarfield,
  updateDemo,
  updateGame,
  updateStars,
} from '../game/engine';
import { GameControls, GameHud, GameOverlay, GameWorld } from '../components';
import { styles } from '../styles/gameStyles';

type ScreenMode = 'splash' | 'playing' | 'gameover';

const playEffect = (player: any, volume = 1) => {
  try {
    player.volume = volume;
    player.seekTo(0);
    player.play();
  } catch (_e) {
    // Ignore if the player is not ready yet.
  }
};

export default function GameScreen() {
  const [fontsLoaded] = useFonts({
    Orbitron_500Medium,
    Orbitron_700Bold,
    Orbitron_900Black,
  });
  const [screen, setScreen] = useState<ScreenMode>('splash');
  const [frame, setFrame] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lastGameSummary, setLastGameSummary] = useState({ score: 0, newHigh: false });

  const screenRef = useRef<ScreenMode>(screen);
  const highScoreRef = useRef(0);
  const runStartHighScoreRef = useRef(0);
  const starsRef = useRef(createStarfield(80));
  const gameRef = useRef(createGameState());
  const demoRef = useRef(createDemoState());
  const inputRef = useRef({
    firing: false,
    touching: false,
    targetX: PLAYER_START_X,
    targetY: SCREEN_HEIGHT * 0.5 - PLAYER_SIZE.h / 2,
  });

  const soundHandlersRef = useRef<any>(null);
  const splashFadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isFadingSplashRef = useRef(false);

  const splashPlayer = useAudioPlayer(require('../../assets/sounds/intromusic.mp3'));
  const laserPlayer = useAudioPlayer(require('../../assets/sounds/laser.wav'));
  const explosionPlayer = useAudioPlayer(require('../../assets/sounds/explosion.wav'));
  const hitPlayer = useAudioPlayer(require('../../assets/sounds/hit.wav'));
  const pickupPlayer = useAudioPlayer(require('../../assets/sounds/pickup.wav'));
  const powerupPlayer = useAudioPlayer(require('../../assets/sounds/powerup.mp3'));

  soundHandlersRef.current = {
    onShoot: (isSpread: boolean) => playEffect(laserPlayer, isSpread ? 0.33 : 0.44),
    onExplosion: () => playEffect(explosionPlayer, 0.58),
    onPlayerHit: () => {
      playEffect(hitPlayer, 0.45);
      Vibration.vibrate(45);
    },
    onHealthPickup: () => playEffect(pickupPlayer, 0.56),
    onWeaponPickup: () => playEffect(powerupPlayer, 0.62),
    onShieldPickup: () => playEffect(powerupPlayer, 0.5),
    onBlastPickup: () => playEffect(powerupPlayer, 0.68),
    onShieldBlock: () => playEffect(hitPlayer, 0.28),
    onGameOver: () => playEffect(explosionPlayer, 0.78),
  };

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
      interruptionModeAndroid: 'duckOthers',
      shouldPlayInBackground: false,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  useEffect(() => {
    let mounted = true;

    const loadHighScore = async () => {
      try {
        const stored = await AsyncStorage.getItem(HIGH_SCORE_KEY);
        const parsed = Number(stored);
        if (mounted && Number.isFinite(parsed) && parsed > 0) {
          setHighScore(parsed);
          highScoreRef.current = parsed;
        }
      } catch (_e) {
        // Keep running if storage is unavailable.
      }
    };

    loadHighScore();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let previous = Date.now();

    const tick = () => {
      const now = Date.now();
      let dt = (now - previous) / 1000;
      previous = now;
      dt = Math.min(dt, 0.035);

      const starPace = screenRef.current === 'playing' && gameRef.current.bossActive ? 0 : 1;
      updateStars(starsRef.current, dt, starPace);

      if (screenRef.current === 'playing') {
        updateGame(
          gameRef.current,
          inputRef.current,
          dt,
          () => {
            const finalScore = gameRef.current.score;
            setLastGameSummary({
              score: finalScore,
              newHigh: finalScore > runStartHighScoreRef.current,
            });
            setScreen('gameover');
          },
          soundHandlersRef.current
        );

        const currentScore = gameRef.current.score;
        if (currentScore > highScoreRef.current) {
          highScoreRef.current = currentScore;
          setHighScore(currentScore);
          AsyncStorage.setItem(HIGH_SCORE_KEY, String(currentScore)).catch(() => {});
        }
      } else {
        updateDemo(demoRef.current, dt);
      }

      setFrame((n) => n + 1);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (screen === 'splash') {
      if (splashFadeIntervalRef.current) {
        clearInterval(splashFadeIntervalRef.current);
        splashFadeIntervalRef.current = null;
      }

      isFadingSplashRef.current = false;
      splashPlayer.loop = true;
      splashPlayer.volume = SPLASH_VOLUME;
      splashPlayer.seekTo(0);
      splashPlayer.play();
      return;
    }

    if (!isFadingSplashRef.current) {
      splashPlayer.pause();
      splashPlayer.seekTo(0);
    }
  }, [screen, splashPlayer]);

  useEffect(() => {
    return () => {
      if (splashFadeIntervalRef.current) {
        clearInterval(splashFadeIntervalRef.current);
        splashFadeIntervalRef.current = null;
      }
    };
  }, []);

  const currentGame = useMemo<any>(() => {
    return screen === 'playing' ? gameRef.current : demoRef.current;
  }, [screen, frame]);
  const activeBoss =
    screen === 'playing' ? (gameRef.current.enemies || []).find((enemy: any) => enemy.type === 'boss') : null;

  const fadeOutSplashMusic = () => {
    if (isFadingSplashRef.current) {
      return;
    }

    isFadingSplashRef.current = true;
    splashPlayer.loop = false;
    const startVolume = Math.max(splashPlayer.volume || SPLASH_VOLUME, 0.08);
    const steps = 12;
    let step = 0;

    if (splashFadeIntervalRef.current) {
      clearInterval(splashFadeIntervalRef.current);
    }

    splashFadeIntervalRef.current = setInterval(() => {
      step += 1;
      const remaining = Math.max(0, 1 - step / steps);
      splashPlayer.volume = startVolume * remaining;

      if (step >= steps) {
        if (splashFadeIntervalRef.current) {
          clearInterval(splashFadeIntervalRef.current);
          splashFadeIntervalRef.current = null;
        }
        splashPlayer.pause();
        splashPlayer.seekTo(0);
        splashPlayer.volume = SPLASH_VOLUME;
        isFadingSplashRef.current = false;
      }
    }, 55);
  };

  const beginGame = () => {
    gameRef.current = createGameState();
    runStartHighScoreRef.current = highScoreRef.current;
    inputRef.current = {
      firing: false,
      touching: false,
      targetX: gameRef.current.playerX,
      targetY: gameRef.current.playerY,
    };
    fadeOutSplashMusic();
    setScreen('playing');
  };

  const toSplash = () => {
    demoRef.current = createDemoState();
    inputRef.current = {
      firing: false,
      touching: false,
      targetX: demoRef.current.playerX,
      targetY: demoRef.current.playerY,
    };
    setScreen('splash');
  };

  const handleTouchStart = (e: any) => {
    const zoneWidth = SCREEN_WIDTH * 0.72;
    inputRef.current.touching = true;
    inputRef.current.targetX = clamp(
      PLAYER_MIN_X + (e.nativeEvent.locationX / zoneWidth) * (PLAYER_MAX_X - PLAYER_MIN_X),
      PLAYER_MIN_X,
      PLAYER_MAX_X
    );
    inputRef.current.targetY = clamp(
      e.nativeEvent.locationY - PLAYER_SIZE.h / 2,
      2,
      SCREEN_HEIGHT - PLAYER_SIZE.h - 2
    );
  };

  const handleTouchMove = (e: any) => {
    const zoneWidth = SCREEN_WIDTH * 0.72;
    inputRef.current.targetX = clamp(
      PLAYER_MIN_X + (e.nativeEvent.locationX / zoneWidth) * (PLAYER_MAX_X - PLAYER_MIN_X),
      PLAYER_MIN_X,
      PLAYER_MAX_X
    );
    inputRef.current.targetY = clamp(
      e.nativeEvent.locationY - PLAYER_SIZE.h / 2,
      2,
      SCREEN_HEIGHT - PLAYER_SIZE.h - 2
    );
  };

  const handleTouchEnd = () => {
    inputRef.current.touching = false;
  };

  if (!fontsLoaded) {
    return <SafeAreaView style={styles.container} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden />

      <View style={styles.gameArea}>
        <View style={styles.worldLayer}>
          <GameWorld currentGame={currentGame} stars={starsRef.current} frame={frame} />
        </View>

        {screen === 'playing' && (
          <>
            <View style={styles.hudLayer} pointerEvents="box-none">
              <GameHud
                score={gameRef.current.score}
                highScore={highScore}
              playerHealth={gameRef.current.playerHealth}
              weaponTimer={gameRef.current.weaponTimer}
              shieldTimer={gameRef.current.shieldTimer}
              level={gameRef.current.level || 1}
              bossActive={Boolean(gameRef.current.bossActive)}
              bossHealth={activeBoss?.hp || 0}
              bossMaxHealth={activeBoss?.maxHp || 1}
            />
            </View>
            <View style={styles.controlsLayer} pointerEvents="box-none">
              <GameControls
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onFirePressIn={() => {
                  inputRef.current.firing = true;
                }}
                onFirePressOut={() => {
                  inputRef.current.firing = false;
                }}
              />
            </View>
          </>
        )}

        {(screen === 'splash' || screen === 'gameover') && (
          <View style={styles.overlayLayer}>
            <GameOverlay
              screen={screen}
              score={lastGameSummary.score}
              newHigh={lastGameSummary.newHigh}
              highScore={highScoreRef.current}
              onBeginGame={beginGame}
              onGoHome={toSplash}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
