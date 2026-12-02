import { type ReactNode, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  type AnimatedStyle,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from './motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** How much a button gives under the finger */
const PRESSED_SCALE = 0.97;

/**
 * A pressable that gives a little under the finger (design §8): it shrinks to 97 % while pressed
 * and comes back when released. The buttons, chips and round icons of the design system are built
 * on it
 */
export function Tappable({
  style,
  pressedStyle,
  children,
  onPressIn,
  onPressOut,
  ...props
}: Omit<PressableProps, 'style' | 'children'> & {
  /** May hold an animated style: a chip's colour that follows its choice */
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  /** Added while the finger is down */
  pressedStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const pressing = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const press = (down: boolean) => {
    setPressed(down);
    scale.set(withTiming(down ? PRESSED_SCALE : 1, { duration: motion.fast }));
  };
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        press(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        press(false);
        onPressOut?.(event);
      }}
      style={[style, pressed && pressedStyle, pressing]}
    >
      {children}
    </AnimatedPressable>
  );
}
