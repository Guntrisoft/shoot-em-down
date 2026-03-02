import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { styles } from './PickupItem.styles';

export default function PickupItem({ pack }) {
  const isWeapon = pack.type === 'weapon';
  const isShield = pack.type === 'shield';
  const isBlast = pack.type === 'blast';
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isShield) {
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [isShield, pulse]);

  const shieldScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1.1],
  });

  const shieldOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0.85],
  });

  return (
    <View
      style={[
        styles.healthPack,
        (isWeapon || isShield || isBlast) && styles.powerupPack,
        { left: pack.x, top: pack.y },
      ]}
    >
      {isWeapon ? (
        <View style={styles.gunIcon}>
          <View style={styles.gunBarrel} />
          <View style={styles.gunBody} />
          <View style={styles.gunGrip} />
        </View>
      ) : isShield ? (
        <View style={styles.shieldIconWrap}>
          <Animated.View
            style={[
              styles.shieldPulseRing,
              { transform: [{ scale: shieldScale }], opacity: shieldOpacity },
            ]}
          />
          <View style={styles.shieldCoreRing} />
          <View style={styles.shieldCoreDot} />
        </View>
      ) : isBlast ? (
        <View style={styles.bombIconWrap}>
          <View style={styles.bombBody} />
          <View style={styles.bombFuse} />
          <View style={styles.bombSparkA} />
          <View style={styles.bombSparkB} />
        </View>
      ) : (
        <>
          <View style={styles.healthCrossVertical} />
          <View style={styles.healthCrossHorizontal} />
        </>
      )}
    </View>
  );
}
