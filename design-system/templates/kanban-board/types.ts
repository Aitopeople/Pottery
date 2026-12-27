export interface Stage {
  id: string;
  label: string;
  tone?: "neutral" | "info" | "success" | "warning" | "primary";
}

export interface Task {
  id: string;
  stage: string;
  title: string;
  team?: string;
  /** A calendar date (local midnight), not a moment. */
  due?: Date;
  readOnly?: boolean;
}
