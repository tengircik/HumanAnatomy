export const nutrientRoutes = [
  "Villus capillaries → hepatic portal vein → liver",
  "Villus capillaries → hepatic portal vein → liver",
  "Chylomicrons → lacteals → thoracic duct → venous blood",
];

// Delays are scenario settings. The uptake history comes from digestiveHistory.
export const defaultDelayMinutes = [0.5, 0.5, 30];

export function transportBalance(cumulative, seconds, delaySeconds) {
  const now = cumulative(seconds);
  const arrived = cumulative(seconds - delaySeconds);
  const before = Math.max(0, seconds - 60);
  const minutes = (seconds - before) / 60;
  return {
    absorbed: now,
    arrived,
    inTransit: Math.max(0, now - arrived),
    uptakeRate: minutes ? (now - cumulative(before)) / minutes : 0,
    arrivalRate: minutes
      ? (arrived - cumulative(before - delaySeconds)) / minutes
      : 0,
  };
}
