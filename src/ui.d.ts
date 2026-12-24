export function toast(text: string, options?: { action?: string; onAction?: () => void; ms?: number }): HTMLElement;
export interface Tick { left: number; total: number; value: string }
export interface Timer {
  readonly running: boolean;
  start(seconds: number): void;
  add(seconds: number): void;
  stop(): void;
  resume(): boolean;
}
export function timer(options?: { onTick?: (tick: Tick) => void; onEnd?: () => void; key?: string }): Timer;
export function clock(seconds: number): string;
export function duration(minutes: number): string;
export interface ChartOptions {
  /** What the line shows, for the table and screen readers */
  label: string;
  /** Oldest first */
  points: [label: string, value: number][];
  unit?: string;
  /** Dashed red line */
  limit?: number;
  /** Which labels may appear under the chart, for example only full hours */
  ticks?: (label: string) => boolean;
  /** Replaces the default number and unit */
  format?: (value: number) => string;
  /** First column of the table. Default "Time" */
  head?: string;
}
export function chart(node: HTMLElement, options: ChartOptions): { update(changes: Partial<ChartOptions>): void };
/** Without a value: the saved choice, or "" for the system setting. With a value: sets and keeps it. */
export function theme(): 'light' | 'dark' | '';
export function theme(value: 'light' | 'dark' | ''): void;
