import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { COUPLE_QUESTIONS } from '../config/questionsConfig';
import { PARTNER_NAME } from '../config/storyConfig';
import { db } from './firebase';

export type PlayerRole = 'wendy' | 'partner';
export type QuestionGameStatus = 'lobby' | 'playing' | 'completed';

export interface PlayerAnswer {
  choice: string;
  note: string;
  reaction: string;
}

export interface QuestionRoundAnswers {
  wendy?: PlayerAnswer;
  partner?: PlayerAnswer;
}

export interface QuestionGameState {
  status: QuestionGameStatus;
  currentIndex: number;
  partnerName: string;
  presence: {
    wendy: boolean;
    partner: boolean;
  };
  answers: Record<string, QuestionRoundAnswers>;
  readyNext: {
    wendy: boolean;
    partner: boolean;
  };
  sessionNumber: number;
}

export const TOTAL_QUESTIONS_COUNT = COUPLE_QUESTIONS.length;
const COLLECTION_NAME = 'juego_preguntas_wendy';
const DOC_ID = 'sesion_actual';

export const INITIAL_QUESTION_GAME_STATE: QuestionGameState = {
  status: 'lobby',
  currentIndex: 0,
  partnerName: PARTNER_NAME,
  presence: { wendy: false, partner: false },
  answers: {},
  readyNext: { wendy: false, partner: false },
  sessionNumber: 1,
};

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function sanitizePlayerAnswer(raw: unknown): PlayerAnswer | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const choice = sanitizeText(obj.choice, 120);
  const note = sanitizeText(obj.note, 450);
  const reaction = sanitizeText(obj.reaction, 24);
  if (!choice) return undefined;
  return { choice, note, reaction };
}

export function sanitizeQuestionGameState(raw: unknown): QuestionGameState {
  if (!raw || typeof raw !== 'object') return INITIAL_QUESTION_GAME_STATE;
  const obj = raw as Record<string, unknown>;

  const status: QuestionGameStatus =
    obj.status === 'playing' || obj.status === 'completed' ? obj.status : 'lobby';

  const rawIndex = typeof obj.currentIndex === 'number' ? Math.floor(obj.currentIndex) : 0;
  const currentIndex = Math.min(TOTAL_QUESTIONS_COUNT, Math.max(0, rawIndex));

  const rawPartnerName = sanitizeText(obj.partnerName, 32);
  const partnerName =
    !rawPartnerName || rawPartnerName === 'Él' ? PARTNER_NAME : rawPartnerName;

  const rawPresence =
    obj.presence && typeof obj.presence === 'object'
      ? (obj.presence as Record<string, unknown>)
      : {};
  const presence = {
    wendy: Boolean(rawPresence.wendy),
    partner: Boolean(rawPresence.partner),
  };

  const rawReady =
    obj.readyNext && typeof obj.readyNext === 'object'
      ? (obj.readyNext as Record<string, unknown>)
      : {};
  const readyNext = {
    wendy: Boolean(rawReady.wendy),
    partner: Boolean(rawReady.partner),
  };

  const answers: Record<string, QuestionRoundAnswers> = {};
  if (obj.answers && typeof obj.answers === 'object') {
    for (const [key, val] of Object.entries(obj.answers as Record<string, unknown>)) {
      const qId = Number(key);
      if (!Number.isInteger(qId) || qId < 1 || qId > TOTAL_QUESTIONS_COUNT) continue;
      if (!val || typeof val !== 'object') continue;
      const roundObj = val as Record<string, unknown>;
      const wendyAns = sanitizePlayerAnswer(roundObj.wendy);
      const partnerAns = sanitizePlayerAnswer(roundObj.partner);
      if (wendyAns || partnerAns) {
        const entry: QuestionRoundAnswers = {};
        if (wendyAns) entry.wendy = wendyAns;
        if (partnerAns) entry.partner = partnerAns;
        answers[String(qId)] = entry;
      }
    }
  }

  const rawSession =
    typeof obj.sessionNumber === 'number' ? Math.floor(obj.sessionNumber) : 1;
  const sessionNumber = Math.min(1000, Math.max(1, rawSession));

  return {
    status,
    currentIndex,
    partnerName,
    presence,
    answers,
    readyNext,
    sessionNumber,
  };
}

function getGameDocRef() {
  if (!db) {
    throw new Error('Firebase no está configurado en este entorno.');
  }
  return doc(db, COLLECTION_NAME, DOC_ID);
}

export function subscribeQuestionGame(
  onChange: (state: QuestionGameState) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onChange(INITIAL_QUESTION_GAME_STATE);
    return () => {};
  }

  return onSnapshot(
    doc(db, COLLECTION_NAME, DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onChange(INITIAL_QUESTION_GAME_STATE);
        return;
      }
      onChange(sanitizeQuestionGameState(snap.data()));
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function joinQuestionGame(
  role: PlayerRole,
  partnerName?: string
): Promise<QuestionGameState> {
  const ref = getGameDocRef();
  return runTransaction(db!, async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists()
      ? sanitizeQuestionGameState(snap.data())
      : INITIAL_QUESTION_GAME_STATE;

    const cleanPartnerName = sanitizeText(partnerName, 32);
    const nextState: QuestionGameState = {
      ...current,
      partnerName:
        role === 'partner' && cleanPartnerName
          ? cleanPartnerName
          : current.partnerName,
      presence: {
        ...current.presence,
        [role]: true,
      },
    };

    tx.set(ref, {
      ...nextState,
      updatedAt: serverTimestamp(),
    });

    return nextState;
  });
}

export async function startQuestionGame(): Promise<QuestionGameState> {
  const ref = getGameDocRef();
  return runTransaction(db!, async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists()
      ? sanitizeQuestionGameState(snap.data())
      : INITIAL_QUESTION_GAME_STATE;

    const restartFromCompleted = current.status === 'completed';
    const nextState: QuestionGameState = restartFromCompleted
      ? {
          ...current,
          status: 'playing',
          currentIndex: 0,
          answers: {},
          readyNext: { wendy: false, partner: false },
          sessionNumber: Math.min(1000, current.sessionNumber + 1),
        }
      : {
          ...current,
          status: 'playing',
          currentIndex: Math.min(TOTAL_QUESTIONS_COUNT - 1, current.currentIndex),
        };

    tx.set(ref, {
      ...nextState,
      updatedAt: serverTimestamp(),
    });

    return nextState;
  });
}

export async function submitQuestionAnswer(
  questionId: number,
  role: PlayerRole,
  choice: string,
  note: string
): Promise<QuestionGameState> {
  const cleanChoice = sanitizeText(choice, 120);
  const cleanNote = sanitizeText(note, 450);
  if (!cleanChoice) {
    throw new Error('Elige una respuesta antes de enviarla.');
  }

  const ref = getGameDocRef();
  const key = String(questionId);

  return runTransaction(db!, async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists()
      ? sanitizeQuestionGameState(snap.data())
      : { ...INITIAL_QUESTION_GAME_STATE, status: 'playing' as const };

    const prevRound = current.answers[key] ?? {};
    const prevPlayer = prevRound[role];

    const nextRound: QuestionRoundAnswers = {
      ...prevRound,
      [role]: {
        choice: cleanChoice,
        note: cleanNote,
        reaction: prevPlayer?.reaction ?? '',
      },
    };

    const nextState: QuestionGameState = {
      ...current,
      status: current.status === 'lobby' ? 'playing' : current.status,
      presence: {
        ...current.presence,
        [role]: true,
      },
      answers: {
        ...current.answers,
        [key]: nextRound,
      },
    };

    tx.set(ref, {
      ...nextState,
      updatedAt: serverTimestamp(),
    });

    return nextState;
  });
}

export async function setPlayerReaction(
  questionId: number,
  role: PlayerRole,
  reaction: string
): Promise<QuestionGameState> {
  const cleanReaction = sanitizeText(reaction, 24);
  const ref = getGameDocRef();
  const key = String(questionId);

  return runTransaction(db!, async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists()
      ? sanitizeQuestionGameState(snap.data())
      : INITIAL_QUESTION_GAME_STATE;

    const prevRound = current.answers[key];
    const prevPlayer = prevRound?.[role];
    if (!prevPlayer) return current;

    const nextState: QuestionGameState = {
      ...current,
      answers: {
        ...current.answers,
        [key]: {
          ...prevRound,
          [role]: {
            ...prevPlayer,
            reaction: cleanReaction,
          },
        },
      },
    };

    tx.set(ref, {
      ...nextState,
      updatedAt: serverTimestamp(),
    });

    return nextState;
  });
}

export async function markReadyForNext(
  role: PlayerRole,
  forceAdvance = false
): Promise<QuestionGameState> {
  const ref = getGameDocRef();
  return runTransaction(db!, async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists()
      ? sanitizeQuestionGameState(snap.data())
      : INITIAL_QUESTION_GAME_STATE;

    if (current.status !== 'playing') return current;

    const nextReady = {
      ...current.readyNext,
      [role]: true,
    };

    const shouldAdvance = forceAdvance || (nextReady.wendy && nextReady.partner);
    let nextIndex = current.currentIndex;
    let nextStatus: QuestionGameStatus = current.status;
    let resetReady = nextReady;

    if (shouldAdvance) {
      if (current.currentIndex + 1 >= TOTAL_QUESTIONS_COUNT) {
        nextIndex = TOTAL_QUESTIONS_COUNT - 1;
        nextStatus = 'completed';
      } else {
        nextIndex = current.currentIndex + 1;
      }
      resetReady = { wendy: false, partner: false };
    }

    const nextState: QuestionGameState = {
      ...current,
      status: nextStatus,
      currentIndex: nextIndex,
      readyNext: resetReady,
    };

    tx.set(ref, {
      ...nextState,
      updatedAt: serverTimestamp(),
    });

    return nextState;
  });
}

export async function resetQuestionGame(
  partnerName?: string
): Promise<QuestionGameState> {
  const ref = getGameDocRef();
  return runTransaction(db!, async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists()
      ? sanitizeQuestionGameState(snap.data())
      : INITIAL_QUESTION_GAME_STATE;

    const cleanPartnerName = sanitizeText(partnerName, 32);
    const nextState: QuestionGameState = {
      status: 'playing',
      currentIndex: 0,
      partnerName: cleanPartnerName || current.partnerName,
      presence: current.presence,
      answers: {},
      readyNext: { wendy: false, partner: false },
      sessionNumber: Math.min(1000, current.sessionNumber + 1),
    };

    tx.set(ref, {
      ...nextState,
      updatedAt: serverTimestamp(),
    });

    return nextState;
  });
}
