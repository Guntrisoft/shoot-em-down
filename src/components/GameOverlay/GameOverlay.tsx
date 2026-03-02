import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { styles } from './GameOverlay.styles';

type GameOverlayProps = {
  screen: 'splash' | 'gameover';
  score: number;
  newHigh: boolean;
  highScore: number;
  onBeginGame: () => void;
  onGoHome: () => void;
};

export default function GameOverlay({
  screen,
  score,
  newHigh,
  highScore,
  onBeginGame,
  onGoHome,
}: GameOverlayProps) {
  return (
    <View style={styles.overlay}>
      <View style={styles.titleWrap}>
        <Text style={styles.titleShadow}>Shoot Em Down</Text>
        <Text style={styles.title}>Shoot Em Down</Text>
        <Text style={styles.titleAccent}>Shoot Em Down</Text>
      </View>

      {screen === 'gameover' && (
        <>
          <Text style={styles.gameOverText}>GAME OVER</Text>
          <Text style={styles.gameOverScoreText}>SCORE: {score}</Text>
          <Text style={[styles.gameOverHighText, newHigh && styles.gameOverHighTextNew]}>
            {newHigh ? 'NEW HIGH SCORE!' : `HIGH SCORE: ${highScore}`}
          </Text>
        </>
      )}

      {screen === 'gameover' ? (
        <View style={styles.gameOverButtons}>
          <Pressable style={styles.startButton} onPress={onBeginGame}>
            <Text style={styles.startButtonText}>Restart</Text>
          </Pressable>
          <Pressable style={[styles.startButton, styles.secondaryButton]} onPress={onGoHome}>
            <Text style={[styles.startButtonText, styles.secondaryButtonText]}>Back to home</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={styles.startButton} onPress={onBeginGame}>
          <Text style={styles.startButtonText}>Start Mission</Text>
        </Pressable>
      )}
    </View>
  );
}
