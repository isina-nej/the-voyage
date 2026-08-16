/**
 * World-space route the ship travels. Control points for a Catmull-Rom spline —
 * wander/noise/wave-drift are layered on top in systems/route.ts, this is the "broad" path.
 * Scale: 1 unit ~= 1 meter. Ship hull is ~14 units long, so this route reads as a few km.
 */
export const ROUTE_POINTS: [number, number, number][] = [
  [0, 0, 30], // harbor departure
  [10, 0, -40],
  [-18, 0, -140],
  [22, 0, -260], // birds flock crosses here (~0.15)
  [-10, 0, -380],
  [30, 0, -480], // passing ship crosses here (~0.35)
  [55, 0, -560],
  [70, 0, -640], // island 01 approach (~0.55)
  [40, 0, -720],
  [-5, 0, -820],
  [15, 0, -920], // final approach, contact island (~1.0)
];

export const WORLD = {
  /** Lateral offset applied when steering toward a look-ahead point, in route-t units. */
  lookAheadDelta: 0.012,
  /** How far ahead (route-t) the camera/UI starts anticipating an upcoming landmark. */
  approachWindow: 0.05,
};
