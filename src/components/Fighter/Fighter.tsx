import React from 'react';
import { View } from 'react-native';
import { styles } from './Fighter.styles';

export default function Fighter({ x, y, shieldActive, shieldPulse = 0 }) {
  const pulseScale = 1 + shieldPulse * 0.06;
  const pulseOpacity = 0.24 + shieldPulse * 0.08;

  return (
    <View style={[styles.fighterFrame, { left: x, top: y }]}> 
      {shieldActive && (
        <>
          <View
            style={[
              styles.shieldOrbOuter,
              { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
            ]}
          />
          <View
            style={[
              styles.shieldOrbInner,
              { transform: [{ scale: 1 + shieldPulse * 0.04 }], opacity: 0.16 + shieldPulse * 0.06 },
            ]}
          />
          <View style={[styles.shieldOrbCore, { opacity: 0.26 + shieldPulse * 0.12 }]} />
        </>
      )}
      <View style={styles.xWingFuselage} />
      <View style={styles.xWingNose} />
      <View style={[styles.xWingWing, styles.xWingWingTop]} />
      <View style={[styles.xWingWing, styles.xWingWingBottom]} />
      <View style={[styles.xWingWingInner, styles.xWingWingInnerTop]} />
      <View style={[styles.xWingWingInner, styles.xWingWingInnerBottom]} />
      <View style={[styles.xWingCannon, styles.xWingCannonTop]} />
      <View style={[styles.xWingCannon, styles.xWingCannonBottom]} />
      <View style={[styles.xWingEngine, styles.xWingEngineTop]} />
      <View style={[styles.xWingEngine, styles.xWingEngineBottom]} />
      <View style={styles.xWingCockpit} />
    </View>
  );
}
