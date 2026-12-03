// The box shown after answering: right/wrong, the correct answer, an example sentence, and a
// collapsible conjugation table.

import language from '@language';
import { expectedText, feedbackFor, otherSideText } from '../lib/grade.js';

export default function Feedback({ card, grade }) {
  const { v } = card;
  const { label, tone } = feedbackFor(grade);

  // Meaning questions also show the other language in brackets, e.g. "to be   (être)".
  const answerLine =
    expectedText(card) + (card.mode === 'meaning' ? `   (${otherSideText(card)})` : '');

  return (
    <div id="result" className={`result ${tone}`}>
      <div>{label}</div>
      <div className="big">{answerLine}</div>

      <div className="ex">
        <div className="fr">{v.example}</div>
        <div className="en">{v.example_en}</div>
      </div>

      <details className="conj">
        <summary>Conjugations</summary>
        <table>
          <tbody>
            {language.tenses.map(({ key, label }) => (
              <tr key={key}>
                <td>{label}</td>
                {/* a missing form is shown as a dash */}
                <td>{v.conjugations[key].map(form => form || '—').join(', ')}</td>
              </tr>
            ))}
            <tr>
              <td>{language.participle.label}</td>
              <td>
                {!v.past_participle
                  ? '—' /* a defective verb with no participle */
                  : language.participle.auxiliary
                    ? `${v.past_participle} (aux. ${v.auxiliary})`
                    : v.past_participle}
              </td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>
  );
}
