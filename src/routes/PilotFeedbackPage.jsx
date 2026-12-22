/**
 * PilotFeedbackPage — /pilot-feedback?pilotId=XXX&liveId=YYY
 * Questionnaire feedback post-Live pour les créateurs pilotes.
 * Soumet dans Firestore creatorFeedback/{pilotId}/{liveId}
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSearchParams } from 'react-router-dom';
import { submitPilotFeedback } from '../services/creatorPilotService.js';

const ACCENT = '#35e3dc';
const COPY = {
  fr: {
    title: 'Votre retour d’expérience', intro: '5 minutes · vos réponses restent confidentielles',
    questions: ["Comment s’est passée votre expérience de live sur Vuvio ?", 'Avez-vous rencontré des difficultés techniques ou de prise en main ?', "Qu’avez-vous particulièrement apprécié ?", "Qu’est-ce qui pourrait être amélioré ?", 'Souhaitez-vous réaliser un autre Live sur Vuvio ?'],
    noDifficulty: 'Non, tout s’est bien passé', yesDifficulty: 'Oui, il y a eu des soucis',
    difficultyPlaceholder: 'Décrivez les difficultés rencontrées…', likedPlaceholder: 'Ce qui vous a plu, surpris ou marqué…', improvePlaceholder: 'Fonctionnalités manquantes, points de friction…',
    yesAgain: 'Oui, avec plaisir !', maybeAgain: 'Peut-être', noAgain: 'Non pour l’instant',
    ratingRequired: 'Veuillez donner une note avant de soumettre.', submitError: 'Erreur lors de l’envoi : ', submitting: 'Envoi en cours…', submit: 'Envoyer mon retour',
    thanks: 'Merci pour votre retour !', thanksBody: 'Votre feedback nous aide à améliorer Vuvio pour tous les créateurs. On vous recontacte bientôt.',
    missing: 'Lien de feedback incomplet', missingBody: 'Ouvrez le lien personnel transmis par l’équipe Vuvio après votre Live.', guide: 'Voir le guide du créateur',
  },
  en: {
    title: 'Your feedback', intro: '5 minutes · your answers remain confidential',
    questions: ['How was your live experience on Vuvio?', 'Did you have any technical or usability difficulties?', 'What did you particularly enjoy?', 'What could be improved?', 'Would you host another Live on Vuvio?'],
    noDifficulty: 'No, everything went well', yesDifficulty: 'Yes, I had some issues',
    difficultyPlaceholder: 'Describe the difficulties…', likedPlaceholder: 'What you enjoyed or found surprising…', improvePlaceholder: 'Missing features or friction points…',
    yesAgain: 'Yes, gladly!', maybeAgain: 'Maybe', noAgain: 'Not for now',
    ratingRequired: 'Please choose a rating before submitting.', submitError: 'Could not submit: ', submitting: 'Submitting…', submit: 'Send feedback',
    thanks: 'Thank you for your feedback!', thanksBody: 'Your feedback helps us improve Vuvio for all creators. We will be in touch soon.',
    missing: 'Incomplete feedback link', missingBody: 'Open the personal link sent by the Vuvio team after your Live.', guide: 'View the creator guide',
  },
};

function StarRating({ value, onChange, lang }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            fontSize: 36, lineHeight: 1,
            color: (hovered || value) >= star ? ACCENT : 'rgba(255,255,255,0.15)',
            transition: 'color 0.1s, transform 0.1s',
            transform: hovered === star ? 'scale(1.15)' : 'scale(1)',
          }}
          aria-label={lang === 'fr' ? `${star} étoile${star > 1 ? 's' : ''}` : `${star} star${star > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function RadioGroup({ name, options, value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '12px 0' }}>
      {options.map(opt => (
        <label
          key={opt.value}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
            padding: '8px 16px', borderRadius: 10, border: '1px solid',
            borderColor: value === opt.value ? ACCENT : 'rgba(255,255,255,0.15)',
            background: value === opt.value ? `${ACCENT}18` : 'rgba(255,255,255,0.03)',
            transition: 'all 0.15s', fontSize: 14, color: '#f2f7f6',
          }}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            style={{ display: 'none' }}
          />
          {opt.label}
        </label>
      ))}
    </div>
  );
}

function TextArea({ value, onChange, placeholder, rows = 4 }) {
  return (
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      style={{
        width: '100%', boxSizing: 'border-box',
        padding: '12px 14px', margin: '12px 0',
        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 10, color: '#f2f7f6', fontSize: 14, lineHeight: 1.5,
        resize: 'vertical', outline: 'none', fontFamily: 'inherit',
      }}
    />
  );
}

function Question({ number, label, children }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 14, padding: '20px 24px', marginBottom: 16,
    }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 28, height: 28, borderRadius: '50%', background: `${ACCENT}22`,
          color: ACCENT, fontSize: 13, fontWeight: 700, flexShrink: 0, marginTop: 1,
        }}>
          {number}
        </span>
        <div style={{ flex: 1 }}>
          <p style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 600, color: '#f2f7f6' }}>{label}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function PilotFeedbackPage() {
  const [params] = useSearchParams();
  const pilotId = params.get('pilotId');
  const liveId  = params.get('liveId');
  const [lang, setLang] = useState(() => {
    const stored = localStorage.getItem('vuvio_lang');
    return stored === 'fr' || stored === 'en' ? stored : navigator.language?.startsWith('fr') ? 'fr' : 'en';
  });
  const t = COPY[lang];

  const [rating,          setRating]          = useState(0);
  const [hadDifficulties, setHadDifficulties] = useState('');
  const [difficultiesText, setDifficultiesText] = useState('');
  const [liked,           setLiked]           = useState('');
  const [improve,         setImprove]         = useState('');
  const [doAgain,         setDoAgain]         = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!rating) { setSubmitError(t.ratingRequired); return; }
    setSubmitting(true);
    setSubmitError('');
    try {
      await submitPilotFeedback({
        pilotId,
        liveId,
        rating,
        hadDifficulties: hadDifficulties === 'yes',
        difficultiesText: hadDifficulties === 'yes' ? difficultiesText : '',
        liked,
        improve,
        doAgain,
      });
      setSubmitted(true);
    } catch (err) {
      console.error('[PilotFeedbackPage] submit failed:', err);
      setSubmitError(`${t.submitError}${err.message}`);
    }
    setSubmitting(false);
  }

  if (!pilotId || !liveId) {
    return <main style={{ minHeight: '100dvh', background: '#071a2b', color: '#f2f7f6', display: 'grid', placeContent: 'center', textAlign: 'center', padding: 24 }}>
      <h1>{t.missing}</h1><p>{t.missingBody}</p><Link to="/creator-guide" style={{ color: ACCENT }}>{t.guide}</Link>
    </main>;
  }

  if (submitted) {
    return (
      <div style={{
        minHeight: '100dvh', background: '#071a2b', display: 'flex', alignItems: 'center',
        justifyContent: 'center', padding: 24, fontFamily: 'inherit',
      }}>
        <div style={{ maxWidth: 440, textAlign: 'center' }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: ACCENT, marginBottom: 12 }}>
            {t.thanks}
          </h1>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>
            {t.thanksBody}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', background: '#071a2b', padding: '32px 16px 64px', fontFamily: 'inherit' }}>
      <div style={{ maxWidth: 600, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <button type="button" onClick={() => setLang(current => {
            const next = current === 'fr' ? 'en' : 'fr';
            localStorage.setItem('vuvio_lang', next);
            return next;
          })} aria-label="Change language" style={{ float: 'right', border: '1px solid rgba(53,227,220,0.3)', borderRadius: 16, background: 'transparent', color: ACCENT, padding: '5px 10px', cursor: 'pointer' }}>{lang === 'fr' ? 'EN' : 'FR'}</button>
          <div style={{ fontSize: 22, fontWeight: 900, color: ACCENT, letterSpacing: '-0.5px', marginBottom: 8 }}>
            vuvio
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#f2f7f6', margin: '0 0 8px' }}>
            {t.title}
          </h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', margin: 0 }}>
            {t.intro}
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          <Question number={1} label={t.questions[0]}>
            <StarRating value={rating} onChange={setRating} lang={lang} />
          </Question>

          <Question number={2} label={t.questions[1]}>
            <RadioGroup
              name="hadDifficulties"
              value={hadDifficulties}
              onChange={setHadDifficulties}
              options={[
                { value: 'no',  label: t.noDifficulty },
                { value: 'yes', label: t.yesDifficulty },
              ]}
            />
            {hadDifficulties === 'yes' && (
              <TextArea
                value={difficultiesText}
                onChange={setDifficultiesText}
                placeholder={t.difficultyPlaceholder}
              />
            )}
          </Question>

          <Question number={3} label={t.questions[2]}>
            <TextArea
              value={liked}
              onChange={setLiked}
              placeholder={t.likedPlaceholder}
            />
          </Question>

          <Question number={4} label={t.questions[3]}>
            <TextArea
              value={improve}
              onChange={setImprove}
              placeholder={t.improvePlaceholder}
            />
          </Question>

          <Question number={5} label={t.questions[4]}>
            <RadioGroup
              name="doAgain"
              value={doAgain}
              onChange={setDoAgain}
              options={[
                { value: 'yes',   label: t.yesAgain },
                { value: 'maybe', label: t.maybeAgain },
                { value: 'no',    label: t.noAgain },
              ]}
            />
          </Question>

          {submitError && (
            <div style={{
              padding: '12px 16px', background: 'rgba(239,68,68,0.12)',
              border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10,
              fontSize: 13, color: '#fca5a5', marginBottom: 16,
            }}>
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              width: '100%', padding: '16px', marginTop: 8,
              background: submitting ? 'rgba(53,227,220,0.5)' : ACCENT,
              color: '#0a0a0a', border: 'none', borderRadius: 12,
              fontWeight: 800, fontSize: 16, cursor: submitting ? 'default' : 'pointer',
              transition: 'background 0.15s',
            }}
          >
            {submitting ? t.submitting : t.submit}
          </button>
        </form>
      </div>
    </div>
  );
}
