import type { ViewProps } from 'react-native';

type Move = { pointerType: string; offsetX: number; offsetY: number };

/** Lets a mouse read a chart by pointing at it. Touch has its own handlers, so it is ignored here. */
export function hover(at: (x: number, y: number) => void, leave: () => void): ViewProps {
  return {
    onPointerMove: (e) => {
      const { pointerType, offsetX, offsetY } = e.nativeEvent as unknown as Move;
      if (pointerType === 'mouse') at(offsetX, offsetY);
    },
    onPointerLeave: (e) => {
      if ((e.nativeEvent as unknown as Move).pointerType === 'mouse') leave();
    },
  };
}
