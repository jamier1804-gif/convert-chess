export interface ReviewStepIdentity {
  stepIndex: number;
  ply: number;
  color: 'white' | 'black';
  uci: string;
  fenBefore: string;
}

export interface ReviewMomentIdentity {
  stepIndex: number;
  color: 'white' | 'black';
  uci: string;
  fenBefore: string;
}

export function momentIndexForStep(
  moments: ReviewMomentIdentity[],
  step: ReviewStepIdentity,
): number {
  const byStep = moments.findIndex((moment) => moment.stepIndex === step.stepIndex);
  if (byStep >= 0) return byStep;
  return moments.findIndex((moment) =>
    moment.color === step.color &&
    moment.uci === step.uci &&
    moment.fenBefore === step.fenBefore
  );
}
