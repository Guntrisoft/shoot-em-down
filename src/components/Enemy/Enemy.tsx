import React from 'react';
import { View } from 'react-native';
import { ENEMY_SIZE, TURRET_BARREL_LENGTH } from '../../game/config';
import { styles } from './Enemy.styles';

export default function Enemy({ enemy }) {
  if (enemy.type === 'turret') {
    const isCeiling = enemy.attachedTo === 'ceiling';
    const turretAngleDeg = enemy.turretAngleDeg ?? 180;
    return (
      <View
        style={[
          styles.turretWrap,
          isCeiling ? styles.turretWrapCeiling : styles.turretWrapFloor,
          {
            left: enemy.x,
            top: enemy.y,
            borderColor: enemy.hard ? '#f59e0b' : '#94a3b8',
          },
        ]}
      >
        <View style={[styles.turretMount, isCeiling ? styles.turretMountCeiling : styles.turretMountFloor]} />
        <View style={[styles.turretCore, enemy.hard && styles.turretCoreHard]}>
          <View style={styles.turretEye} />
        </View>
        <View
          style={[
            styles.turretBarrel,
            {
              left: enemy.w * 0.5 - TURRET_BARREL_LENGTH * 0.5,
              top: enemy.h * 0.5 - 3,
              transform: [{ rotate: `${turretAngleDeg}deg` }],
            },
          ]}
        />
      </View>
    );
  }

  if (enemy.type === 'boss') {
    const palette = enemy.bossPalette || {
      hull: '#334155',
      border: '#e2e8f0',
      cockpit: '#7dd3fc',
      glow: '#38bdf8',
    };

    return (
      <View
        style={[
          styles.bossBody,
          {
            left: enemy.x,
            top: enemy.y,
            width: enemy.w,
            height: enemy.h,
            backgroundColor: palette.hull,
            borderColor: palette.border,
          },
        ]}
      >
        <View style={styles.bossPanel} />
        <View style={styles.bossWingLeft} />
        <View style={styles.bossWingRight} />
        <View style={[styles.bossCockpit, { backgroundColor: palette.cockpit }]} />
        <View style={[styles.bossEngineGlowA, { backgroundColor: palette.glow }]} />
        <View style={[styles.bossEngineGlowB, { backgroundColor: palette.glow }]} />
      </View>
    );
  }

  const isHard = enemy.hard;
  const w = enemy.w || ENEMY_SIZE.w;
  const h = enemy.h || ENEMY_SIZE.h;
  return (
    <View
      style={[
        styles.enemyBody,
        {
          left: enemy.x,
          top: enemy.y,
          width: w,
          height: h,
          borderRadius: Math.max(7, h * 0.34),
          backgroundColor: isHard ? '#7c2d12' : '#7f1d1d',
          borderColor: isHard ? '#fdba74' : '#fca5a5',
        },
      ]}
    >
      <View style={[styles.enemyShadowUnder, { left: 2, right: 4, bottom: -3, height: Math.max(4, h * 0.18) }]} />
      <View
        style={[
          styles.enemyNoseCone,
          {
            left: -Math.max(8, w * 0.16),
            top: h * 0.32,
            width: Math.max(10, w * 0.2),
            height: Math.max(7, h * 0.34),
            borderRadius: Math.max(5, h * 0.2),
          },
          isHard && styles.enemyNoseConeHard,
        ]}
      />
      <View style={[styles.enemyTopHighlight, { left: w * 0.08, right: w * 0.2, top: 3, height: Math.max(4, h * 0.18) }]} />
      <View style={[styles.enemyHullBand, { left: w * 0.12, right: w * 0.24, top: h * 0.42, height: Math.max(3, h * 0.17) }]} />
      <View
        style={[
          styles.enemyCockpitShell,
          {
            right: Math.max(8, w * 0.2),
            top: h * 0.22,
            width: Math.max(12, w * 0.24),
            height: Math.max(12, h * 0.52),
            borderRadius: Math.max(6, h * 0.26),
          },
        ]}
      >
        <View
          style={[
            styles.enemyCockpitGlass,
            {
              width: Math.max(8, w * 0.14),
              height: Math.max(8, h * 0.28),
              borderRadius: Math.max(4, h * 0.14),
            },
            isHard && styles.enemyCockpitGlassHard,
          ]}
        />
      </View>
      <View
        style={[
          styles.enemyWingBlade,
          styles.enemyWingBladeTop,
          {
            right: Math.max(8, w * 0.16),
            width: Math.max(18, w * 0.46),
            height: Math.max(5, h * 0.24),
          },
        ]}
      />
      <View
        style={[
          styles.enemyWingBlade,
          styles.enemyWingBladeBottom,
          {
            right: Math.max(8, w * 0.16),
            width: Math.max(18, w * 0.46),
            height: Math.max(5, h * 0.24),
          },
        ]}
      />
      <View style={[styles.enemyPanelStrip, { left: w * 0.14, top: h * 0.64, width: Math.max(18, w * 0.42), height: Math.max(2, h * 0.1) }]}>
        <View style={styles.enemyPanelDot} />
        <View style={styles.enemyPanelDot} />
        <View style={styles.enemyPanelDot} />
        <View style={styles.enemyPanelDot} />
      </View>
      <View style={[styles.enemyEngineHousing, { right: -2, top: h * 0.26, width: Math.max(10, w * 0.2), height: Math.max(10, h * 0.46), borderRadius: Math.max(5, h * 0.23) }]}>
        <View style={[styles.enemyEngineCore, isHard && styles.enemyEngineCoreHard]} />
      </View>
      <View
        style={[
          styles.enemyEngineGlow,
          { right: -Math.max(6, w * 0.11), top: h * 0.35, width: Math.max(5, w * 0.1), height: Math.max(6, h * 0.26) },
          isHard && styles.enemyEngineGlowHard,
        ]}
      />
    </View>
  );
}
