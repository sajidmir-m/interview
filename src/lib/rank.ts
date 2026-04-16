export const SCREENING_WEIGHT = 0.4;
export const INTERVIEW_WEIGHT = 0.6;

export function computeFinalScore(screeningScore: number, interviewScore: number): number {
  const finalScore =
    screeningScore * SCREENING_WEIGHT + interviewScore * INTERVIEW_WEIGHT;

  return Number(finalScore.toFixed(2));
}

