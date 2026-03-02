import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  leftControlZone: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '72%',
    zIndex: 31,
    elevation: 31,
  },
  fireButton: {
    position: 'absolute',
    right: 20,
    bottom: 26,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    borderWidth: 3,
    borderColor: '#7f1d1d',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
    zIndex: 32,
    elevation: 32,
  },
  fireButtonPressed: {
    transform: [{ scale: 0.95 }],
    backgroundColor: 'rgba(248, 113, 113, 0.95)',
  },
  fireButtonText: {
    color: '#fee2e2',
    fontWeight: '900',
    letterSpacing: 1,
    fontSize: 16,
  },
});
