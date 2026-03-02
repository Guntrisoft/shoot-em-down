import React from 'react';
import { View } from 'react-native';
import { styles } from './Bullet.styles';

export default function Bullet({ bullet, enemy = false }) {
  return (
    <View
      style={[
        styles.bullet,
        {
          left: bullet.x,
          top: bullet.y,
          width: bullet.w,
          height: bullet.h,
          backgroundColor: enemy ? '#fca5a5' : '#38bdf8',
        },
      ]}
    />
  );
}
