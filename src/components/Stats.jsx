// The score line: this session's results, plus totals across all saved piles.

export default function Stats({ session, piles, saveFailed, onReset }) {
  const sorted = Object.values(piles);
  const known = sorted.filter(p => p === 'always').length;
  const unknown = sorted.filter(p => p === 'dont').length;

  return (
    <div className="stats">
      <span>Session <b id="sCorrect">{session.correct}</b>/<b id="sTotal">{session.total}</b></span>
      <span>Streak <b id="sStreak">{session.streak}</b></span>
      <span>Know it <b id="sLearned">{known}</b></span>
      <span>Don't know <b id="sDont">{unknown}</b></span>
      {saveFailed && <span className="syncerror">Couldn't save to your account</span>}
      <button className="ghost" id="reset" style={{ marginLeft: 'auto', padding: '2px 10px' }} onClick={onReset}>
        Reset progress
      </button>
    </div>
  );
}
