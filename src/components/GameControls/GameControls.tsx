import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { styles } from './GameControls.styles';

type GameControlsProps = {
  onTouchStart: (event: any) => void;
  onTouchMove: (event: any) => void;
  onTouchEnd: () => void;
  onFirePressIn: () => void;
  onFirePressOut: () => void;
};

export default function GameControls({
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onFirePressIn,
  onFirePressOut,
}: GameControlsProps) {
  return (
    <>
      <View
        style={styles.leftControlZone}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      />

      <Pressable
        style={({ pressed }) => [styles.fireButton, pressed && styles.fireButtonPressed]}
        onPressIn={onFirePressIn}
        onPressOut={onFirePressOut}
      >
        <Text style={styles.fireButtonText}>FIRE</Text>
      </Pressable>
    </>
  );
}
