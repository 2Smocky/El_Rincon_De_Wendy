import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  COUPLE_QUESTIONS,
  EMPATHY_REACTIONS,
  type CoupleQuestion,
} from '../../config/questionsConfig';
import { HER_NAME, PARTNER_NAME } from '../../config/storyConfig';
import {
  INITIAL_QUESTION_GAME_STATE,
  TOTAL_QUESTIONS_COUNT,
  joinQuestionGame,
  markReadyForNext,
  resetQuestionGame,
  setPlayerReaction,
  startQuestionGame,
  submitQuestionAnswer,
  subscribeQuestionGame,
  type PlayerAnswer,
  type PlayerRole,
  type QuestionGameState,
  type QuestionRoundAnswers,
} from '../../lib/questionGameFirestore';

gsap.registerPlugin(useGSAP);

interface CouplesQuestionGameProps {
  onBackToFinale: () => void;
  onBackToMap: () => void;
}

type PlayMode = 'live' | 'local';

function CharacterBadgeAvatar({ role }: { role: PlayerRole }) {
  if (role === 'wendy') {
    return (
      <svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#F9E1E5" stroke="#C85A6E" strokeWidth="2" />
        <path
          d="M18 32 C14 44 17 55 23 58 L41 58 C47 55 50 44 46 32 Z"
          fill="#3A2227"
        />
        <circle cx="32" cy="31" r="14" fill="#F5CFB9" />
        <path
          d="M17 31 C17 18 23 13 32 13 C41 13 47 18 47 31 C43 24 38 20 30 22 C24 23 20 26 17 31 Z"
          fill="#3A2227"
        />
        <circle cx="42" cy="21" r="3.4" fill="#E8A5B2" stroke="#C9963B" strokeWidth="1.2" />
        <path d="M25 31 Q27.5 28.5 30 31" fill="none" stroke="#3B2328" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M35 31 Q37.5 28.5 40 31" fill="none" stroke="#3B2328" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M28.5 37 Q32 40.5 35.5 37" fill="none" stroke="#3B2328" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#FCECD8" stroke="#C9963B" strokeWidth="2" />
      <circle cx="32" cy="32" r="14.5" fill="#F4CBB2" />
      <path
        d="M17 30 C16 18 24 12 33 13 C42 14 48 20 47 30 C44 24 39 21 32 22 C26 20 21 24 17 30 Z"
        fill="#4E312D"
      />
      <path d="M25 32 Q27.5 29.5 30 32" fill="none" stroke="#3B2328" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M35 32 Q37.5 29.5 40 32" fill="none" stroke="#3B2328" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="22.5" y="28.5" width="8.5" height="6.2" rx="2.6" fill="#FFFAF4" fillOpacity="0.2" stroke="#2D1B1E" strokeWidth="1.5" />
      <rect x="33.5" y="28.5" width="8.5" height="6.2" rx="2.6" fill="#FFFAF4" fillOpacity="0.2" stroke="#2D1B1E" strokeWidth="1.5" />
      <path d="M31 31 L33.5 31" stroke="#2D1B1E" strokeWidth="1.4" />
      <path d="M28.5 38 Q32 41.5 35.5 38" fill="none" stroke="#3B2328" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function getOtherRole(role: PlayerRole): PlayerRole {
  return role === 'wendy' ? 'partner' : 'wendy';
}

function getRoleDisplayName(role: PlayerRole, partnerName: string): string {
  return role === 'wendy' ? HER_NAME : partnerName || PARTNER_NAME;
}

export function CouplesQuestionGame({
  onBackToFinale,
  onBackToMap,
}: CouplesQuestionGameProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  const [playMode, setPlayMode] = useState<PlayMode>('live');
  const [liveState, setLiveState] = useState<QuestionGameState>(INITIAL_QUESTION_GAME_STATE);
  const [localState, setLocalState] = useState<QuestionGameState>({
    ...INITIAL_QUESTION_GAME_STATE,
    presence: { wendy: true, partner: true },
  });

  const [selectedRole, setSelectedRole] = useState<PlayerRole>('wendy');
  const [selectedChoice, setSelectedChoice] = useState<string>('');
  const [noteText, setNoteText] = useState<string>('');
  const [editingAnswer, setEditingAnswer] = useState(false);
  const [localPassScreen, setLocalPassScreen] = useState(false);
  const [syncError, setSyncError] = useState<string>('');
  const [busyAction, setBusyAction] = useState(false);

  const activeState = playMode === 'live' ? liveState : localState;

  useEffect(() => {
    if (playMode !== 'live') return;
    setSyncError('');
    const unsub = subscribeQuestionGame(
      (nextState) => {
        setLiveState(nextState);
        setSyncError('');
      },
      () => {
        setSyncError(
          'Aún no pudimos conectar la sala en vivo. Pueden jugar ahora mismo en este dispositivo o revisar las reglas de Firebase.'
        );
      }
    );
    return () => unsub();
  }, [playMode]);

  const currentQuestion: CoupleQuestion =
    COUPLE_QUESTIONS[
      Math.min(COUPLE_QUESTIONS.length - 1, Math.max(0, activeState.currentIndex))
    ];

  const currentRound: QuestionRoundAnswers =
    activeState.answers[String(currentQuestion.id)] ?? {};
  const myAnswer: PlayerAnswer | undefined = currentRound[selectedRole];
  const otherRole = getOtherRole(selectedRole);
  const otherAnswer: PlayerAnswer | undefined = currentRound[otherRole];
  const bothAnsweredCurrent = Boolean(currentRound.wendy && currentRound.partner);

  const partnerDisplayName =
    activeState.partnerName && activeState.partnerName !== 'Él'
      ? activeState.partnerName
      : PARTNER_NAME;
  const myName = getRoleDisplayName(selectedRole, partnerDisplayName);
  const otherName = getRoleDisplayName(otherRole, partnerDisplayName);

  // Sincronizar campos al cambiar de pregunta, sesión o editar respuesta
  useEffect(() => {
    setEditingAnswer(false);
    setSelectedChoice(myAnswer?.choice ?? '');
    setNoteText(myAnswer?.note ?? '');
  }, [currentQuestion.id, activeState.sessionNumber, selectedRole, playMode]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-qgame="reveal-panel"]',
          { autoAlpha: 0, y: 14, scale: 0.98 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'power2.out' }
        );
      });
      return () => mm.revert();
    },
    {
      scope: rootRef,
      dependencies: [
        activeState.status,
        currentQuestion.id,
        bothAnsweredCurrent,
        localPassScreen,
      ],
    }
  );

  const matchCount = useMemo(() => {
    return COUPLE_QUESTIONS.reduce((acc, q) => {
      const r = activeState.answers[String(q.id)];
      if (r?.wendy && r?.partner && r.wendy.choice === r.partner.choice) {
        return acc + 1;
      }
      return acc;
    }, 0);
  }, [activeState.answers]);

  const handleSelectRole = async (role: PlayerRole) => {
    setSelectedRole(role);
    if (playMode === 'live') {
      try {
        await joinQuestionGame(role, PARTNER_NAME);
      } catch {
        // Error manejado por el listener si faltan permisos
      }
    }
  };

  const handleStartOrContinue = async () => {
    if (busyAction) return;
    setSyncError('');

    if (playMode === 'local') {
      setSelectedRole('wendy');
      setLocalPassScreen(false);
      setLocalState((prev) => ({
        ...prev,
        status: 'playing',
        partnerName: PARTNER_NAME,
        presence: { wendy: true, partner: true },
        currentIndex: prev.status === 'completed' ? 0 : prev.currentIndex,
        answers: prev.status === 'completed' ? {} : prev.answers,
        readyNext: { wendy: false, partner: false },
        sessionNumber:
          prev.status === 'completed' ? prev.sessionNumber + 1 : prev.sessionNumber,
      }));
      return;
    }

    setBusyAction(true);
    try {
      await joinQuestionGame(selectedRole, PARTNER_NAME);
      await startQuestionGame();
    } catch {
      setSyncError(
        'No se pudo iniciar la sala en vivo. Pueden cambiar a "Jugar en este dispositivo" con el botón de abajo.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!selectedChoice || busyAction) return;
    setSyncError('');

    if (playMode === 'local') {
      const qKey = String(currentQuestion.id);
      setLocalState((prev) => {
        const prevRound = prev.answers[qKey] ?? {};
        const updatedRound: QuestionRoundAnswers = {
          ...prevRound,
          [selectedRole]: {
            choice: selectedChoice,
            note: noteText.trim(),
            reaction: prevRound[selectedRole]?.reaction ?? '',
          },
        };
        return {
          ...prev,
          status: 'playing',
          answers: {
            ...prev.answers,
            [qKey]: updatedRound,
          },
        };
      });
      setEditingAnswer(false);

      const otherAlreadyAnswered = Boolean(currentRound[otherRole]);
      if (!otherAlreadyAnswered) {
        setLocalPassScreen(true);
      }
      return;
    }

    setBusyAction(true);
    try {
      await submitQuestionAnswer(
        currentQuestion.id,
        selectedRole,
        selectedChoice,
        noteText
      );
      setEditingAnswer(false);
    } catch {
      setSyncError('No pudimos guardar tu respuesta. Intenta de nuevo.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleLocalHandoffReady = () => {
    const nextRole = getOtherRole(selectedRole);
    setSelectedRole(nextRole);
    setLocalPassScreen(false);
  };

  const handleReaction = async (questionId: number, emoji: string) => {
    const nextReaction = myAnswer?.reaction === emoji ? '' : emoji;
    if (playMode === 'local') {
      const qKey = String(questionId);
      setLocalState((prev) => {
        const prevRound = prev.answers[qKey];
        const prevPlayer = prevRound?.[selectedRole];
        if (!prevPlayer) return prev;
        return {
          ...prev,
          answers: {
            ...prev.answers,
            [qKey]: {
              ...prevRound,
              [selectedRole]: { ...prevPlayer, reaction: nextReaction },
            },
          },
        };
      });
      return;
    }

    try {
      await setPlayerReaction(questionId, selectedRole, nextReaction);
    } catch {
      // Silencioso para no interrumpir la lectura
    }
  };

  const handleNextQuestion = async (forceAdvance = false) => {
    if (busyAction) return;
    if (playMode === 'local') {
      setLocalPassScreen(false);
      setSelectedRole('wendy');
      setLocalState((prev) => {
        const isLast = prev.currentIndex + 1 >= TOTAL_QUESTIONS_COUNT;
        return {
          ...prev,
          status: isLast ? 'completed' : 'playing',
          currentIndex: isLast ? TOTAL_QUESTIONS_COUNT - 1 : prev.currentIndex + 1,
          readyNext: { wendy: false, partner: false },
        };
      });
      return;
    }

    setBusyAction(true);
    try {
      await markReadyForNext(selectedRole, forceAdvance);
    } catch {
      setSyncError('No pudimos avanzar de pregunta. Intenta otra vez.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRestartGame = async () => {
    if (busyAction) return;
    if (playMode === 'local') {
      setSelectedRole('wendy');
      setLocalPassScreen(false);
      setLocalState((prev) => ({
        status: 'playing',
        currentIndex: 0,
        partnerName: PARTNER_NAME,
        presence: { wendy: true, partner: true },
        answers: {},
        readyNext: { wendy: false, partner: false },
        sessionNumber: prev.sessionNumber + 1,
      }));
      return;
    }

    setBusyAction(true);
    try {
      await resetQuestionGame(PARTNER_NAME);
    } catch {
      setSyncError('No pudimos reiniciar la partida en vivo.');
    } finally {
      setBusyAction(false);
    }
  };

  const switchToLocalMode = () => {
    setPlayMode('local');
    setSyncError('');
    setSelectedRole('wendy');
    setLocalPassScreen(false);
  };

  const renderHeaderNav = () => (
    <div className="qgame-topbar">
      <div className="qgame-topbar-left">
        <button
          type="button"
          className="qgame-back-pill"
          onClick={onBackToFinale}
        >
          <span aria-hidden="true">←</span>
          <span>Animación final</span>
        </button>
        <button
          type="button"
          className="qgame-back-pill"
          onClick={onBackToMap}
        >
          <span>Mapa del Corazón</span>
        </button>
      </div>

      <span className="qgame-mode-badge">
        {playMode === 'live' ? '● En vivo juntos' : '● En este dispositivo'}
      </span>
    </div>
  );

  // ---------------- VISTA: LOBBY ----------------
  if (activeState.status === 'lobby') {
    const hasProgress = Object.keys(activeState.answers).length > 0;

    return (
      <section
        className="questions-game-screen"
        ref={rootRef}
        aria-label="Juego de preguntas en pareja"
      >
        <div className="questions-game-shell">
          {renderHeaderNav()}

          <div className="qgame-card qgame-lobby-card" data-qgame="reveal-panel">
            <span className="qgame-eyebrow">Para conversar, sanar y elegirnos mejor</span>
            <h2 className="qgame-title">Juego de preguntas</h2>
            <p className="qgame-subtitle">
              Un espacio para responder al tiempo desde el corazón, ver si nuestra
              historia va mejorando, pensar qué vale la pena recordar o soltar, y
              seguir creciendo juntos.
            </p>

            <div className="qgame-mode-switcher" role="group" aria-label="Modo de juego">
              <button
                type="button"
                className={`qgame-mode-tab${playMode === 'live' ? ' is-active' : ''}`}
                onClick={() => setPlayMode('live')}
              >
                En vivo (2 celulares)
              </button>
              <button
                type="button"
                className={`qgame-mode-tab${playMode === 'local' ? ' is-active' : ''}`}
                onClick={switchToLocalMode}
              >
                Juntos en este dispositivo
              </button>
            </div>

            {syncError && (
              <div className="qgame-alert" role="status">
                <p>{syncError}</p>
                <button
                  type="button"
                  className="qgame-inline-link"
                  onClick={switchToLocalMode}
                >
                  Cambiar a este dispositivo ahora
                </button>
              </div>
            )}

            {playMode === 'live' && (
              <>
                <p className="qgame-section-label">¿Quién eres en esta pantalla?</p>
                <div className="qgame-role-grid">
                  <button
                    type="button"
                    className={`qgame-role-card${selectedRole === 'wendy' ? ' is-selected' : ''}`}
                    onClick={() => handleSelectRole('wendy')}
                  >
                    <CharacterBadgeAvatar role="wendy" />
                    <div className="qgame-role-info">
                      <strong>{HER_NAME}</strong>
                      <span>
                        {activeState.presence.wendy ? 'Conectada aquí' : 'Toca para entrar'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`qgame-role-card${selectedRole === 'partner' ? ' is-selected' : ''}`}
                    onClick={() => handleSelectRole('partner')}
                  >
                    <CharacterBadgeAvatar role="partner" />
                    <div className="qgame-role-info">
                      <strong>{partnerDisplayName}</strong>
                      <span>
                        {activeState.presence.partner ? 'Conectado aquí' : 'Toca para entrar'}
                      </span>
                    </div>
                  </button>
                </div>
              </>
            )}

            <div className="qgame-lobby-actions">
              <button
                type="button"
                className="password-submit-btn qgame-primary-btn"
                onClick={handleStartOrContinue}
                disabled={busyAction}
              >
                <span>
                  {hasProgress
                    ? `Continuar pregunta ${activeState.currentIndex + 1} de ${TOTAL_QUESTIONS_COUNT}`
                    : 'Empezar juntos'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------- VISTA: RESUMEN FINAL ----------------
  if (activeState.status === 'completed') {
    const qMemory = activeState.answers['2'];
    const qBetter = activeState.answers['4'];
    const qGoldenRule = activeState.answers['10'];
    const qFinalPromise = activeState.answers['12'];

    return (
      <section
        className="questions-game-screen"
        ref={rootRef}
        aria-label="Resumen de nuestro juego de preguntas"
      >
        <div className="questions-game-shell">
          {renderHeaderNav()}

          <div className="qgame-card qgame-summary-card" data-qgame="reveal-panel">
            <span className="qgame-eyebrow">Capítulo completado juntos</span>
            <h2 className="qgame-title">Nuestro pulso de reconciliación</h2>
            <p className="qgame-subtitle">
              Coincidieron directamente en{' '}
              <strong>
                {matchCount} de {TOTAL_QUESTIONS_COUNT}
              </strong>{' '}
              preguntas, y en cada diferencia también encontraron una oportunidad
              para cuidarse mejor.
            </p>

            <div className="qgame-highlights-grid">
              <article className="qgame-highlight-box">
                <h3>¿Recordar todo o soltar?</h3>
                <p>
                  <strong>{HER_NAME}:</strong> {qMemory?.wendy?.choice ?? 'Sin respuesta'}
                </p>
                <p>
                  <strong>{partnerDisplayName}:</strong>{' '}
                  {qMemory?.partner?.choice ?? 'Sin respuesta'}
                </p>
              </article>

              <article className="qgame-highlight-box">
                <h3>¿Nuestra historia va mejorando?</h3>
                <p>
                  <strong>{HER_NAME}:</strong> {qBetter?.wendy?.choice ?? 'Sin respuesta'}
                </p>
                <p>
                  <strong>{partnerDisplayName}:</strong>{' '}
                  {qBetter?.partner?.choice ?? 'Sin respuesta'}
                </p>
              </article>

              <article className="qgame-highlight-box">
                <h3>Nuestro pacto y promesa</h3>
                <p>
                  <strong>Regla:</strong>{' '}
                  {qGoldenRule?.wendy?.choice || qGoldenRule?.partner?.choice || 'Cuidarnos'}
                </p>
                <p>
                  <strong>Mensaje:</strong>{' '}
                  {qFinalPromise?.wendy?.note ||
                    qFinalPromise?.partner?.note ||
                    qFinalPromise?.wendy?.choice ||
                    'Seguir eligiéndonos'}
                </p>
              </article>
            </div>

            <div className="qgame-journal-list">
              <h3 className="qgame-journal-heading">Diario de nuestras 12 respuestas</h3>
              {COUPLE_QUESTIONS.map((q) => {
                const round = activeState.answers[String(q.id)];
                return (
                  <div key={q.id} className="qgame-journal-item">
                    <p className="qgame-journal-question">
                      <span>{q.id}.</span> {q.prompt}
                    </p>
                    <div className="qgame-journal-answers">
                      <div>
                        <strong>{HER_NAME}:</strong> {round?.wendy?.choice ?? '—'}
                        {round?.wendy?.note && <em>“{round.wendy.note}”</em>}
                      </div>
                      <div>
                        <strong>{partnerDisplayName}:</strong>{' '}
                        {round?.partner?.choice ?? '—'}
                        {round?.partner?.note && <em>“{round.partner.note}”</em>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="qgame-summary-actions">
              <button
                type="button"
                className="password-submit-btn qgame-primary-btn"
                onClick={handleRestartGame}
                disabled={busyAction}
              >
                Jugar otra ronda juntos
              </button>
              <button
                type="button"
                className="replay-story-btn"
                onClick={onBackToFinale}
              >
                Volver a la animación final
              </button>
              <button
                type="button"
                className="replay-story-btn"
                onClick={onBackToMap}
              >
                Volver al Mapa del Corazón
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------- VISTA: PASO SECRETO (SOLO MODO DISPOSITIVO LOCAL) ----------------
  if (playMode === 'local' && localPassScreen && !bothAnsweredCurrent) {
    return (
      <section
        className="questions-game-screen"
        ref={rootRef}
        aria-label="Turno de tu pareja"
      >
        <div className="questions-game-shell">
          {renderHeaderNav()}

          <div className="qgame-card qgame-handoff-card" data-qgame="reveal-panel">
            <CharacterBadgeAvatar role={otherRole} />
            <h2 className="qgame-title">Tu respuesta quedó guardada en secreto</h2>
            <p className="qgame-subtitle">
              Ahora pásale el dispositivo a <strong>{otherName}</strong> para que
              responda la pregunta {currentQuestion.id} sin ver lo que elegiste.
            </p>
            <button
              type="button"
              className="password-submit-btn qgame-primary-btn"
              onClick={handleLocalHandoffReady}
            >
              Soy {otherName}, estoy listo/a
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ---------------- VISTA: RONDA ACTIVA (PREGUNTA O REVELACIÓN) ----------------
  const progressPercent = Math.round(
    ((activeState.currentIndex + 1) / TOTAL_QUESTIONS_COUNT) * 100
  );
  const sameChoice =
    bothAnsweredCurrent &&
    currentRound.wendy?.choice === currentRound.partner?.choice;
  const iAmReadyNext = activeState.readyNext[selectedRole];
  const otherIsReadyNext = activeState.readyNext[otherRole];
  const showWaitingCard = Boolean(myAnswer) && !editingAnswer && !bothAnsweredCurrent;

  return (
    <section
      className="questions-game-screen"
      ref={rootRef}
      aria-label={`Pregunta ${currentQuestion.id} de ${TOTAL_QUESTIONS_COUNT}`}
    >
      <div className="questions-game-shell">
        {renderHeaderNav()}

        <div className="qgame-progress-wrap">
          <div className="qgame-progress-meta">
            <span>{currentQuestion.chapterLabel}</span>
            <span>
              Pregunta <strong>{currentQuestion.id}</strong> de {TOTAL_QUESTIONS_COUNT}
            </span>
          </div>
          <div className="qgame-progress-track" aria-hidden="true">
            <div
              className="qgame-progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {syncError && (
          <div className="qgame-alert" role="status">
            <p>{syncError}</p>
            <button
              type="button"
              className="qgame-inline-link"
              onClick={switchToLocalMode}
            >
              Cambiar a modo en este dispositivo
            </button>
          </div>
        )}

        <div className="qgame-card" data-qgame="reveal-panel">
          <div className="qgame-question-head">
            <span className="qgame-player-pill">
              Respondiendo como: <strong>{myName}</strong>
            </span>
            {!bothAnsweredCurrent && (
              <span
                className={`qgame-status-chip${otherAnswer ? ' is-ready' : ''}`}
              >
                {otherAnswer
                  ? `${otherName} ya respondió en secreto 💌`
                  : `${otherName} aún está pensando...`}
              </span>
            )}
          </div>

          <h2 className="qgame-question-title">{currentQuestion.prompt}</h2>

          {/* FASE 3: REVELACIÓN SIMULTÁNEA */}
          {bothAnsweredCurrent ? (
            <div className="qgame-reveal-body">
              {sameChoice && (
                <div className="qgame-match-banner">
                  ✨ Coincidieron en cómo lo sienten hoy
                </div>
              )}

              <div className="qgame-reveal-grid">
                <article className="qgame-answer-card qgame-answer-card--wendy">
                  <header className="qgame-answer-head">
                    <CharacterBadgeAvatar role="wendy" />
                    <div>
                      <strong>{HER_NAME}</strong>
                      {currentRound.wendy?.reaction && (
                        <span className="qgame-reaction-pill">
                          {currentRound.wendy.reaction}
                        </span>
                      )}
                    </div>
                  </header>
                  <p className="qgame-answer-choice">{currentRound.wendy?.choice}</p>
                  {currentRound.wendy?.note && (
                    <p className="qgame-answer-note">“{currentRound.wendy.note}”</p>
                  )}
                </article>

                <article className="qgame-answer-card qgame-answer-card--partner">
                  <header className="qgame-answer-head">
                    <CharacterBadgeAvatar role="partner" />
                    <div>
                      <strong>{partnerDisplayName}</strong>
                      {currentRound.partner?.reaction && (
                        <span className="qgame-reaction-pill">
                          {currentRound.partner.reaction}
                        </span>
                      )}
                    </div>
                  </header>
                  <p className="qgame-answer-choice">{currentRound.partner?.choice}</p>
                  {currentRound.partner?.note && (
                    <p className="qgame-answer-note">“{currentRound.partner.note}”</p>
                  )}
                </article>
              </div>

              <div className="qgame-talk-box">
                <strong>Para conversar un minuto:</strong>
                <p>{currentQuestion.talkPrompt}</p>
              </div>

              <div className="qgame-reactions-row" role="group" aria-label="Reaccionar con cariño">
                {EMPATHY_REACTIONS.map((item) => {
                  const active = myAnswer?.reaction === item.emoji;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`qgame-reaction-btn${active ? ' is-selected' : ''}`}
                      onClick={() => handleReaction(currentQuestion.id, item.emoji)}
                    >
                      <span aria-hidden="true">{item.emoji}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="qgame-next-actions">
                <button
                  type="button"
                  className="password-submit-btn qgame-primary-btn"
                  onClick={() => handleNextQuestion(playMode === 'local')}
                  disabled={busyAction || (playMode === 'live' && iAmReadyNext)}
                >
                  {playMode === 'live' && iAmReadyNext
                    ? `Esperando a ${otherName} para avanzar...`
                    : currentQuestion.id >= TOTAL_QUESTIONS_COUNT
                    ? 'Ver nuestro resumen final'
                    : 'Listos para la siguiente pregunta'}
                </button>

                {playMode === 'live' && (iAmReadyNext || !otherIsReadyNext) && (
                  <button
                    type="button"
                    className="qgame-inline-link"
                    onClick={() => handleNextQuestion(true)}
                    disabled={busyAction}
                  >
                    {otherIsReadyNext
                      ? `${otherName} ya está listo · Avanzar juntos`
                      : 'Avanzar los dos juntos ahora'}
                  </button>
                )}
              </div>
            </div>
          ) : showWaitingCard ? (
            /* FASE 2B: ESPERA EN SECRETO */
            <div className="qgame-waiting-box">
              <div className="qgame-waiting-heart" aria-hidden="true">
                💌
              </div>
              <h3>Tu respuesta quedó guardada en secreto</h3>
              <p>
                Cuando <strong>{otherName}</strong> envíe la suya, se revelarán las
                dos al mismo tiempo para conversar sin filtros.
              </p>
              <button
                type="button"
                className="replay-story-btn"
                onClick={() => setEditingAnswer(true)}
              >
                Editar mi respuesta mientras tanto
              </button>
            </div>
          ) : (
            /* FASE 2A: FORMULARIO DE RESPUESTA */
            <div className="qgame-answer-form">
              <div className="qgame-choices-grid" role="radiogroup" aria-label="Opciones de respuesta">
                {currentQuestion.choices.map((choice) => {
                  const isSelected = selectedChoice === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`qgame-choice-chip${isSelected ? ' is-selected' : ''}`}
                      onClick={() => setSelectedChoice(choice)}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>

              <div className="qgame-note-field">
                <label htmlFor="qgame-note-textarea">
                  Cuéntale un poco más (opcional)
                </label>
                <textarea
                  id="qgame-note-textarea"
                  rows={3}
                  maxLength={400}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={currentQuestion.notePlaceholder}
                />
                <span className="qgame-char-count">{noteText.length}/400</span>
              </div>

              <button
                type="button"
                className="password-submit-btn qgame-primary-btn"
                onClick={handleSubmitAnswer}
                disabled={!selectedChoice || busyAction}
              >
                {busyAction
                  ? 'Guardando en secreto...'
                  : 'Enviar mi respuesta en secreto'}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
