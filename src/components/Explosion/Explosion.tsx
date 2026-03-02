import React from 'react';
import { View } from 'react-native';
import { styles } from './Explosion.styles';

export default function Explosion({ blast }) {
  const progress = 1 - blast.life / blast.maxLife;
  const size = Math.max(6, blast.radius * progress);
  const opacity = Math.max(0, 1 - progress * 1.12);

  return (
    <View
      style={[
        styles.explosion,
        {
          left: blast.x - size / 2,
          top: blast.y - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity,
          backgroundColor: blast.color,
        },
      ]}
    />
  );
}
