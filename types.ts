
export interface Shot {
  id: string;
  type: 'shot';
  name: string;
  duration: number;
  imageRef: string;
  model: string;
  action: string;
  props: string;
  camera: string;
}

export interface Break {
  id: string;
  type: 'break';
  name: string;
  duration: number;
}

export type PlanItem = Shot | Break;

export interface ProductionPlan {
  name: string;
  shots: PlanItem[];
  logo?: string;
}

export interface ProgressState {
  currentShotIndex: number;
  totalTimeAdjustment: number;
  currentShotStartTime: number;
}