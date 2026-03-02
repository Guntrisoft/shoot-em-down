import React from 'react';
import { Text, View } from 'react-native';
import { MAX_HEALTH } from '../../game/config';
import { styles } from './GameHud.styles';

type GameHudProps = {
  score: number;
  highScore: number;
  playerHealth: number;
  weaponTimer: number;
  shieldTimer: number;
  level: number;
  bossActive: boolean;
  bossHealth: number;
  bossMaxHealth: number;
};

export default function GameHud({
  score,
  highScore,
  playerHealth,
  weaponTimer,
  shieldTimer,
  level,
  bossActive,
  bossHealth,
  bossMaxHealth,
}: GameHudProps) {
  return (
    <>
      <View style={styles.levelWrap}>
        <Text style={styles.levelText}>LEVEL {level}</Text>
      </View>

      <View style={styles.scoreWrap}>
        <Text style={styles.scoreLabel}>SCORE</Text>
        <Text style={styles.scoreValue}>{score}</Text>
        <Text style={styles.highScoreValue}>HIGH {Math.max(highScore, score)}</Text>
      </View>

      <View style={styles.healthWrap}>
        <Text style={styles.healthLabel}>HEALTH</Text>
        <View style={styles.healthTrack}>
          <View
            style={[
              styles.healthFill,
              {
                width: `${(playerHealth / MAX_HEALTH) * 100}%`,
                backgroundColor: playerHealth > 45 ? '#10b981' : '#ef4444',
              },
            ]}
          />
        </View>
      </View>

      {weaponTimer > 0 && (
        <View style={styles.weaponBuffWrap}>
          <Text style={styles.weaponBuffText}>SPREAD SHOT {weaponTimer.toFixed(1)}s</Text>
        </View>
      )}

      {shieldTimer > 0 && (
        <View style={[styles.weaponBuffWrap, styles.shieldBuffWrap]}>
          <Text style={[styles.weaponBuffText, styles.shieldBuffText]}>
            SHIELD {shieldTimer.toFixed(1)}s
          </Text>
        </View>
      )}

      {bossActive && (
        <View style={styles.bossWrap}>
          <Text style={styles.bossLabel}>FINAL BOSS</Text>
          <View style={styles.bossTrack}>
            <View
              style={[
                styles.bossFill,
                { width: `${Math.max(0, Math.min(100, (bossHealth / bossMaxHealth) * 100))}%` },
              ]}
            />
          </View>
        </View>
      )}
    </>
  );
}
