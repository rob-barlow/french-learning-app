// The whole page. It owns the two pieces of state (saved progress and the running quiz)
// and wires them to the components, which are otherwise just markup.

import VERBS from './data/verbs.js';
import FlashCard from './components/FlashCard.jsx';
import Header from './components/Header.jsx';
import PilesPanel from './components/PilesPanel.jsx';
import Settings from './components/Settings.jsx';
import Stats from './components/Stats.jsx';
import { useProgress } from './hooks/useProgress.js';
import { useQuiz } from './hooks/useQuiz.js';

export default function App() {
  const { settings, piles, setSettings, setPile, clearPiles } = useProgress();
  const quiz = useQuiz({ settings, piles, setPile });

  // Any setting changes which verbs are in play, so start a fresh deck with the new value.
  function changeSetting(key, value) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    quiz.startOver(next, piles);
  }

  function resetProgress() {
    if (!confirm('Reset all learning progress?')) return;
    clearPiles();
    quiz.resetSession();
    quiz.startOver(settings, {});
  }

  if (!VERBS.length) {
    return <main><p>Could not load verb data.</p></main>;
  }

  return (
    <main>
      <Header />
      <Settings settings={settings} onChange={changeSetting} />
      <Stats session={quiz.session} piles={piles} onReset={resetProgress} />
      <FlashCard quiz={quiz} setPile={setPile} />
      <PilesPanel piles={piles} setPile={setPile} />
      <p className="foot">
        Tip: press Enter to check, Enter again for the next card. Accents are optional — a missing accent is marked "nearly". Frequency ranks: Lexique 3.83 (CC BY-SA).
      </p>
    </main>
  );
}
