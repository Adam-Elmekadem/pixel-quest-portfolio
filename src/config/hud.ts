/** 8-frame health bar strip from the cyberpunk GUI pack: 1 = full, 8 = empty */
export const HEALTH_BAR_FRAMES = 8;

export function healthBarKey(frame: number): string {
  return `hud-health-${frame}`;
}

export function healthBarPath(frame: number): string {
  return `assets/ui/cyberpunk/2 Bars/HealthBar${frame}.png`;
}
