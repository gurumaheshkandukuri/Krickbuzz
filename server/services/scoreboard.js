/**
 * Computes exact cricket scoreboard state strictly from stored ball rows.
 * Only legal deliveries (isLegal === true) increment legalBalls and overs.
 *
 * @param {Array<Object>} balls
 * @param {Object} [match]
 * @returns {{ runs: number, wickets: number, legalBalls: number, overs: string, runRate: string, currentInnings: number, lastSeq: number }}
 */
function computeScoreboard(balls = [], match = {}) {
  const lastSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;
  const currentInnings =
    balls.length > 0
      ? balls[balls.length - 1].innings
      : match.current_innings || match.currentInnings || 1;

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const ball of balls) {
    if (ball.innings !== currentInnings) continue;

    const batRuns = Number(ball.runs_off_bat ?? ball.runs ?? 0);
    const extras = Number(ball.extras ?? 0);
    runs += batRuns + extras;

    const isWicket = Boolean(ball.is_wicket ?? ball.isWicket);
    if (isWicket) {
      wickets += 1;
    }

    const isLegal =
      ball.is_legal !== undefined
        ? Boolean(ball.is_legal)
        : ball.isLegal !== undefined
          ? Boolean(ball.isLegal)
          : true;

    if (isLegal) {
      legalBalls += 1;
    }
  }

  const completedOvers = Math.floor(legalBalls / 6);
  const ballsInCurrentOver = legalBalls % 6;
  const overs = `${completedOvers}.${ballsInCurrentOver}`;
  const runRate = legalBalls === 0 ? '0.00' : ((runs * 6) / legalBalls).toFixed(2);

  return {
    runs,
    wickets,
    legalBalls,
    overs,
    runRate,
    currentInnings,
    lastSeq,
  };
}

module.exports = {
  computeScoreboard,
};
