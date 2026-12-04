import type { SideId } from '@/sports/tennis';

/** The point buttons next to each name: + counts the point at once, − takes back the last one */
export type PointControls = {
  canAdd: boolean;
  canRemove: (side: SideId) => boolean;
  onAdd: (side: SideId) => void;
  onRemove: (side: SideId) => void;
};
