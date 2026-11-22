'use client';

import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from '@/components/game/turnstile-widget';
import {
  retryWithPolicy,
  runWithAbortTimeout,
  throwIfRetryCancelled,
} from '@/components/game/retry';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { clientEnv } from '@/env/client';
import {
  initGame,
  normalizeInput,
  remainingTimeFromDeadline,
  submitAnswer,
  type Answer,
  type GameState,
} from '@/lib/gameEngine';
import { shareChallenge, shouldPreferNativeShare } from '@/lib/share';
import { cn } from '@/lib/utils';
import { saveScoreCard } from '@/lib/score-card';
import { categoryMeta, type CategorySlug } from '@/lib/name100-data';
import {
  IconCalendarStats,
  IconListDetails,
  IconMessage,
  IconPlayerStop,
  IconRefresh,
  IconSend,
  IconShare,
  IconTrophy,
  IconUsers,
  IconX,
} from '@tabler/icons-react';
import { Link } from '@tanstack/react-router';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const categoryMonogramStyles: Record<string, string> = {
  actresses: 'bg-[#e11d78]/20 text-[#fb7185] border-[#e11d78]/35',
  musicians: 'bg-[#7c3aed]/20 text-[#c4b5fd] border-[#7c3aed]/35',
  athletes: 'bg-[#059669]/20 text-[#6ee7b7] border-[#059669]/35',
  scientists: 'bg-[#0284c7]/20 text-[#7dd3fc] border-[#0284c7]/35',
  politicians: 'bg-[#d97706]/20 text-[#fcd34d] border-[#d97706]/35',
  historical: 'bg-[#c026d3]/20 text-[#f0abfc] border-[#c026d3]/35',
  business: 'bg-[#0891b2]/20 text-[#67e8f9] border-[#0891b2]/35',
  activists: 'bg-[#65a30d]/20 text-[#bef264] border-[#65a30d]/35',
  other: 'bg-[#e0683b]/20 text-[#f5b093] border-[#e0683b]/35',
};

type WikiProfile = {
  thumbnail?: string;
  description?: string;
};

const categoryLabels: Record<string, string> = {
  actresses: 'Acting',
  musicians: 'Music',
  athletes: 'Sports',
  scientists: 'Science',
  politicians: 'Public',
  historical: 'History',
  business: 'Business',
  activists: 'Activism',
  other: 'More',
};

const SESSION_RETRY_ATTEMPTS = 3;
const SESSION_RETRY_DELAY_MS = 150;
const SESSION_START_WINDOW_MS = 5_000;

class GameSessionRequestError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean
  ) {
    super(message);
  }
}

type StoredGame = {
  guessedNames: string[];
  remainingTime: number;
  deadlineMs?: number;
  startedAt?: number;
  sessionToken?: string;
  sessionExpiresAt?: number;
  isGameOver: boolean;
  isStarted: boolean;
};

type LeaderboardEntry = {
  id: string;
  playerName: string;
  score: number;
  durationMs: number;
  createdAt: string;
};

type GameComment = {
  id: string;
  displayName: string;
  message: string;
  score: number | null;
  createdAt: string;
};

type CommunityData = {
  leaderboard: LeaderboardEntry[];
  comments: GameComment[];
};

type Name100GameProps = {
  answers: Answer[];
  targetScore?: number;
  durationSeconds?: number;
  gameId?: string;
  storageKey?: string;
  storageCookie?: string;
  ariaLabel?: string;
  placeholder?: string;
  emptyTagsText?: string;
  activeHint?: string;
  idleHint?: string;
  missText?: string;
  challengeTitle?: string;
  subjectLabel?: string;
  categoryContext?: string[];
};

function readStoredGame(storageKey: string, storageCookie: string) {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored) return JSON.parse(stored) as StoredGame;
  } catch {
    // Try cookie fallback below.
  }

  try {
    const cookie = document.cookie
      .split('; ')
      .find((item) => item.startsWith(`${storageCookie}=`));
    if (!cookie) return null;

    return JSON.parse(
      decodeURIComponent(cookie.slice(storageCookie.length + 1))
    ) as StoredGame;
  } catch {
    return null;
  }
}

function persistGame(
  state: GameState,
  started: boolean,
  deadlineMs: number | null,
  startedAt: number | null,
  sessionToken: string,
  sessionExpiresAt: number | null,
  storageKey: string,
  storageCookie: string
) {
  const stored: StoredGame = {
    guessedNames: state.guessedAnswers.map((answer) => answer.name),
    remainingTime: state.remainingTime,
    deadlineMs: state.isGameOver ? undefined : (deadlineMs ?? undefined),
    startedAt: startedAt ?? undefined,
    sessionToken: sessionToken || undefined,
    sessionExpiresAt: sessionExpiresAt ?? undefined,
    isGameOver: state.isGameOver,
    isStarted: started,
  };
  const serialized = JSON.stringify(stored);

  try {
    window.localStorage.setItem(storageKey, serialized);
    return;
  } catch {
    // Fall back to a first-party cookie when localStorage is blocked.
  }

  try {
    // biome-ignore lint/suspicious/noDocumentCookie: fallback only when localStorage is unavailable.
    document.cookie = `${storageCookie}=${encodeURIComponent(
      serialized
    )}; path=/; max-age=2592000; SameSite=Lax`;
  } catch {
    // Gameplay must continue even if progress cannot be persisted.
  }
}

function clearStoredGame(storageKey: string, storageCookie: string) {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore unavailable storage APIs.
  }

  try {
    // biome-ignore lint/suspicious/noDocumentCookie: clears the fallback cookie.
    document.cookie = `${storageCookie}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    // Ignore unavailable cookie APIs.
  }
}

export function Name100Game({
  answers,
  targetScore = 100,
  durationSeconds = 720,
  gameId = 'women',
  storageKey = 'name100:women:v2',
  storageCookie = 'name100_women_v2',
  ariaLabel = 'Name 100 Women game',
  placeholder = "Type a famous woman's name...",
  activeHint = 'Keep going. Think by category.',
  idleHint = 'Press Enter after each name. Your timer starts on the first accepted guess.',
  missText = 'Not in the current answer list. Check the spelling or try another name.',
  challengeTitle,
  subjectLabel,
  categoryContext = [],
}: Name100GameProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const deadlineRef = useRef<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const isStartedRef = useRef(false);
  const roundGenerationRef = useRef(0);
  const sessionRequestRef = useRef<Promise<string> | null>(null);
  const sessionAbortRef = useRef<AbortController | null>(null);
  const scoreTurnstileRef = useRef<TurnstileWidgetHandle>(null);
  const commentTurnstileRef = useRef<TurnstileWidgetHandle>(null);
  const missingAnswerTurnstileRef = useRef<TurnstileWidgetHandle>(null);
  const scoreSubmissionInFlightRef = useRef(false);
  const [gameState, setGameState] = useState<GameState>(() =>
    initGame(answers, { durationSeconds })
  );
  const [input, setInput] = useState('');
  const [message, setMessage] = useState('');
  const [shareStatus, setShareStatus] = useState('');
  const [imageStatus, setImageStatus] = useState('');
  const [isEndConfirmOpen, setIsEndConfirmOpen] = useState(false);
  const [lastRejectedGuess, setLastRejectedGuess] = useState('');
  const [isStarted, setIsStarted] = useState(false);
  const [hasRestoredGame, setHasRestoredGame] = useState(false);
  const [period, setPeriod] = useState<'daily' | 'all'>('daily');
  const [sortOrder, setSortOrder] = useState<'added' | 'az'>('added');
  const [wikiProfiles, setWikiProfiles] = useState<Record<string, WikiProfile>>(
    {}
  );
  const wikiRequestedRef = useRef<Set<string>>(new Set());
  const [community, setCommunity] = useState<CommunityData>({
    leaderboard: [],
    comments: [],
  });
  const [communityStatus, setCommunityStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const [playerName, setPlayerName] = useState('');
  const [commentMessage, setCommentMessage] = useState('');
  const [scoreSubmitStatus, setScoreSubmitStatus] = useState('');
  const [commentSubmitStatus, setCommentSubmitStatus] = useState('');
  const [missingAnswerNote, setMissingAnswerNote] = useState('');
  const [missingAnswerStatus, setMissingAnswerStatus] = useState('');
  const [isMissingAnswerSubmitting, setIsMissingAnswerSubmitting] =
    useState(false);
  const [isScoreSubmitting, setIsScoreSubmitting] = useState(false);
  const [isScoreSaved, setIsScoreSaved] = useState(false);
  const [isRestartConfirmOpen, setIsRestartConfirmOpen] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [scoreTurnstileToken, setScoreTurnstileToken] = useState('');
  const [commentTurnstileToken, setCommentTurnstileToken] = useState('');
  const [missingAnswerTurnstileToken, setMissingAnswerTurnstileToken] =
    useState('');
  const turnstileSiteKey = clientEnv.VITE_TURNSTILE_SITE_KEY ?? '';
  const communitySubmissionConfigured = Boolean(turnstileSiteKey);
  const inputId = `name100-input-${storageKey}`;
  const playerNameId = `name100-player-${storageKey}`;
  const commentId = `name100-comment-${storageKey}`;
  const missingAnswerNameId = `name100-missing-answer-${storageKey}`;
  const missingAnswerModeId = `name100-missing-mode-${storageKey}`;
  const missingAnswerNoteId = `name100-missing-note-${storageKey}`;
  const guessedKeys = useMemo(
    () =>
      new Set(
        gameState.guessedAnswers.map((answer) => normalizeInput(answer.name))
      ),
    [gameState.guessedAnswers]
  );
  const missedAnswers = useMemo(
    () =>
      answers
        .filter((answer) => !guessedKeys.has(normalizeInput(answer.name)))
        .slice(0, targetScore),
    [answers, guessedKeys, targetScore]
  );
  const shareTitle = challengeTitle ?? getChallengeTitle(gameId);
  const challengeDate = gameId.startsWith('daily:')
    ? gameId.slice(6)
    : undefined;
  const categoryNames = categoryContext.map(
    (category) => categoryMeta[category as CategorySlug]?.title ?? category
  );
  const shareSubject = subjectLabel ?? getSubjectLabel(gameId);
  const resultState =
    gameState.score >= targetScore
      ? 'completed'
      : gameState.remainingTime <= 0
        ? 'time-up'
        : 'ended';
  const elapsedSeconds =
    startedAtRef.current === null
      ? 0
      : Math.max(0, durationSeconds - gameState.remainingTime);
  const loadCommunity = useCallback(async () => {
    setCommunityStatus('loading');
    try {
      const response = await fetch(
        `/api/game/community?gameId=${encodeURIComponent(
          gameId
        )}&period=${period}`
      );
      const result = (await response.json()) as {
        ok: boolean;
        data?: CommunityData;
      };
      if (!response.ok || !result.ok || !result.data) throw new Error();
      setCommunity(result.data);
      setCommunityStatus('ready');
    } catch {
      setCommunityStatus('error');
    }
  }, [gameId, period]);

  useEffect(() => {
    void loadCommunity();
  }, [loadCommunity]);

  useEffect(() => {
    inputRef.current?.focus();
    try {
      setPlayerName(window.localStorage.getItem('name100:player-name') ?? '');
    } catch {
      // The name can still be entered without storage.
    }
  }, []);

  useEffect(() => {
    try {
      const parsed = readStoredGame(storageKey, storageCookie);
      if (!parsed) {
        setHasRestoredGame(true);
        return;
      }

      const guessedAnswers = parsed.guessedNames
        .map((name) =>
          answers.find(
            (answer) => normalizeInput(answer.name) === normalizeInput(name)
          )
        )
        .filter((answer): answer is Answer => Boolean(answer));
      const deadlineMs =
        parsed.deadlineMs ?? Date.now() + parsed.remainingTime * 1000;
      const remainingTime = parsed.isGameOver
        ? parsed.remainingTime
        : parsed.isStarted
          ? remainingTimeFromDeadline(deadlineMs)
          : durationSeconds;
      const isGameOver = parsed.isGameOver || remainingTime === 0;

      deadlineRef.current = deadlineMs;
      startedAtRef.current =
        parsed.startedAt ?? deadlineMs - durationSeconds * 1000;
      if (
        parsed.sessionToken &&
        parsed.sessionExpiresAt &&
        parsed.sessionExpiresAt >= Date.now()
      ) {
        setSessionToken(parsed.sessionToken);
        setSessionExpiresAt(parsed.sessionExpiresAt);
      }
      setGameState({
        ...initGame(answers, { durationSeconds }),
        score: guessedAnswers.length,
        guessedAnswers,
        remainingTime,
        isGameOver,
      });
      const restoredIsStarted = parsed.isStarted && !isGameOver;
      isStartedRef.current = restoredIsStarted;
      setIsStarted(restoredIsStarted);
    } catch {
      isStartedRef.current = false;
      clearStoredGame(storageKey, storageCookie);
    } finally {
      setHasRestoredGame(true);
    }
  }, [answers, durationSeconds, storageCookie, storageKey]);

  useEffect(() => {
    if (!hasRestoredGame) return;

    persistGame(
      gameState,
      isStarted,
      deadlineRef.current,
      startedAtRef.current,
      sessionToken,
      sessionExpiresAt,
      storageKey,
      storageCookie
    );
  }, [
    gameState,
    hasRestoredGame,
    isStarted,
    sessionExpiresAt,
    sessionToken,
    storageCookie,
    storageKey,
  ]);

  useEffect(
    () => () => {
      roundGenerationRef.current += 1;
      sessionAbortRef.current?.abort();
    },
    []
  );

  useEffect(() => {
    if (!isStarted || gameState.isGameOver || !deadlineRef.current) return;

    const interval = window.setInterval(() => {
      setGameState((current) => {
        const remainingTime = remainingTimeFromDeadline(
          deadlineRef.current ?? Date.now()
        );
        if (remainingTime === 0) {
          return { ...current, remainingTime, isGameOver: true };
        }

        return { ...current, remainingTime };
      });
    }, 500);

    return () => window.clearInterval(interval);
  }, [gameState.isGameOver, isStarted]);

  useEffect(() => {
    const missing = gameState.guessedAnswers.filter(
      (answer) => !wikiRequestedRef.current.has(answer.id)
    );
    if (missing.length === 0) return;

    let cancelled = false;
    for (const answer of missing) {
      wikiRequestedRef.current.add(answer.id);
      const slug = encodeURIComponent(answer.name.replace(/ /g, '_'));
      void fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`)
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            data: {
              thumbnail?: { source?: string };
              description?: string;
            } | null
          ) => {
            if (cancelled || !data) return;
            const thumbnail = data.thumbnail?.source;
            const description = data.description;
            if (!thumbnail && !description) return;
            setWikiProfiles((prev) => ({
              ...prev,
              [answer.id]: { thumbnail, description },
            }));
          }
        )
        .catch(() => {
          // Graceful fallback to local monogram & hint.
        });
    }

    return () => {
      cancelled = true;
    };
  }, [gameState.guessedAnswers]);

  const minutes = Math.floor(gameState.remainingTime / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (gameState.remainingTime % 60).toString().padStart(2, '0');
  const progress = Math.min(100, (gameState.score / targetScore) * 100);
  const remainingCount = Math.max(0, targetScore - gameState.score);
  const displayedAnswers = useMemo(() => {
    const indexed = gameState.guessedAnswers.map((answer, idx) => ({
      answer,
      orderIndex: idx + 1,
    }));
    if (sortOrder === 'az') {
      return [...indexed].sort((a, b) =>
        a.answer.name.localeCompare(b.answer.name)
      );
    }
    return [...indexed].reverse();
  }, [gameState.guessedAnswers, sortOrder]);
  const eyebrowPrompt =
    gameId === 'men'
      ? 'NAME A FAMOUS MAN'
      : gameId.startsWith('daily:')
        ? "TODAY'S DAILY 30"
        : 'NAME A FAMOUS WOMAN';
  const eyebrowAction =
    gameId === 'men' ? 'HE JOINS THE ROLL ↵' : 'SHE JOINS THE ROLL ↵';

  function requestGameSession(startedAt: number) {
    if (sessionRequestRef.current) return sessionRequestRef.current;

    const generation = roundGenerationRef.current;
    const controller = new AbortController();
    sessionAbortRef.current = controller;
    const request = (async () => {
      const result = await retryWithPolicy(
        async () => {
          if (Date.now() >= startedAt + SESSION_START_WINDOW_MS) {
            throw new GameSessionRequestError(
              'The game session start window has expired.',
              false
            );
          }

          const remainingWindowMs =
            startedAt + SESSION_START_WINDOW_MS - Date.now();
          const { response, body } = await runWithAbortTimeout(
            async (attemptSignal) => {
              const response = await fetch('/api/game/session', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ gameId, durationSeconds, startedAt }),
                signal: attemptSignal,
              });
              const body = (await response.json()) as {
                ok: boolean;
                data?: { sessionToken?: unknown; expiresAt?: unknown };
              };
              return { response, body };
            },
            {
              timeoutMs: remainingWindowMs,
              parentSignal: controller.signal,
            }
          );
          if (
            !response.ok ||
            !body.ok ||
            typeof body.data?.sessionToken !== 'string' ||
            typeof body.data.expiresAt !== 'number'
          ) {
            throw new GameSessionRequestError(
              'Game session could not be created.',
              response.status === 429 || response.status >= 500
            );
          }
          return {
            sessionToken: body.data.sessionToken,
            expiresAt: body.data.expiresAt,
          };
        },
        {
          attempts: SESSION_RETRY_ATTEMPTS,
          delayMs: SESSION_RETRY_DELAY_MS,
          signal: controller.signal,
          isCurrent: () => generation === roundGenerationRef.current,
          shouldRetry: (error) =>
            (!(error instanceof GameSessionRequestError) || error.retryable) &&
            Date.now() + SESSION_RETRY_DELAY_MS <
              startedAt + SESSION_START_WINDOW_MS,
        }
      );

      throwIfRetryCancelled(
        controller.signal,
        () => generation === roundGenerationRef.current
      );

      setSessionToken(result.sessionToken);
      setSessionExpiresAt(result.expiresAt);
      return result.sessionToken;
    })()
      .catch((error: unknown) => {
        if (
          !controller.signal.aborted &&
          generation === roundGenerationRef.current
        ) {
          setScoreSubmitStatus(
            'This round can be played, but it cannot be submitted.'
          );
        }
        throw error;
      })
      .finally(() => {
        if (generation !== roundGenerationRef.current) return;
        if (sessionAbortRef.current === controller) {
          sessionAbortRef.current = null;
        }
        if (sessionRequestRef.current === request) {
          sessionRequestRef.current = null;
        }
      });

    sessionRequestRef.current = request;
    return request;
  }

  function submitGuess(value: string) {
    if (gameState.isGameOver) return;

    const guess = value.trim();
    if (!guess) {
      setLastRejectedGuess('');
      setMessage('Type a name to make a guess.');
      return;
    }

    const result = submitAnswer(guess, gameState, answers, { targetScore });

    if (result.isCorrect && !isStartedRef.current) {
      const now = Date.now();
      isStartedRef.current = true;
      startedAtRef.current = now;
      deadlineRef.current = now + durationSeconds * 1000;
      setIsStarted(true);
      void requestGameSession(now).catch(() => undefined);
    }
    const nextState =
      result.newState.score >= targetScore
        ? { ...result.newState, isGameOver: true }
        : result.newState;
    if (result.isDuplicate) {
      setLastRejectedGuess('');
      setMessage(`Already guessed "${guess}" — try another name.`);
      setInput('');
    } else if (result.isCorrect) {
      setLastRejectedGuess('');
      setMessage(`${result.newState.guessedAnswers.at(-1)?.name} counts.`);
      setInput('');
    } else {
      setLastRejectedGuess(guess);
      setMessage(missText);
    }

    setGameState(nextState);
  }

  async function submitMissingAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isMissingAnswerSubmitting) return;

    setIsMissingAnswerSubmitting(true);
    setMissingAnswerStatus('Sending...');
    try {
      if (!communitySubmissionConfigured) {
        throw new Error('Feedback submission is temporarily unavailable.');
      }
      if (!missingAnswerTurnstileToken) {
        throw new Error('Complete human verification before sending.');
      }

      const response = await fetch('/api/game/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: lastRejectedGuess,
          gameId,
          note: missingAnswerNote,
          pagePath: location.pathname,
          turnstileToken: missingAnswerTurnstileToken,
        }),
      });
      const result = (await response.json()) as {
        ok: boolean;
        error?: { message?: string };
      };
      if (!response.ok || !result.ok) {
        throw new Error(
          result.error?.message ?? 'Feedback could not be submitted.'
        );
      }

      setMissingAnswerNote('');
      setMissingAnswerStatus("Thanks, we'll review it.");
    } catch (error) {
      setMissingAnswerStatus(
        error instanceof Error
          ? error.message
          : 'Feedback could not be submitted.'
      );
    } finally {
      setIsMissingAnswerSubmitting(false);
      setMissingAnswerTurnstileToken('');
      missingAnswerTurnstileRef.current?.reset();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitGuess(input);
  }

  function resetGame(force = false) {
    if (!force && gameState.score > 0 && !gameState.isGameOver) {
      setIsRestartConfirmOpen(true);
      return;
    }

    const nextState = initGame(answers, { durationSeconds });
    deadlineRef.current = null;
    startedAtRef.current = null;
    isStartedRef.current = false;
    roundGenerationRef.current += 1;
    sessionAbortRef.current?.abort();
    sessionAbortRef.current = null;
    sessionRequestRef.current = null;
    scoreSubmissionInFlightRef.current = false;
    setSessionToken('');
    setSessionExpiresAt(null);
    setScoreTurnstileToken('');
    scoreTurnstileRef.current?.reset();
    setGameState(nextState);
    setInput('');
    setMessage('');
    setShareStatus('');
    setImageStatus('');
    setIsEndConfirmOpen(false);
    setLastRejectedGuess('');
    setMissingAnswerNote('');
    setMissingAnswerStatus('');
    setMissingAnswerTurnstileToken('');
    missingAnswerTurnstileRef.current?.reset();
    setScoreSubmitStatus('');
    setIsScoreSubmitting(false);
    setIsScoreSaved(false);
    setIsRestartConfirmOpen(false);
    setIsStarted(false);
    clearStoredGame(storageKey, storageCookie);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function requestResetGame() {
    resetGame();
  }

  function requestEndRound() {
    if (gameState.score > 0 && !gameState.isGameOver) {
      setIsEndConfirmOpen(true);
      return;
    }
    endRound();
  }

  function endRound() {
    setIsEndConfirmOpen(false);
    if (gameState.isGameOver) return;
    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
    }
    isStartedRef.current = false;
    setIsStarted(false);
    setInput('');
    setLastRejectedGuess('');
    setGameState((current) => ({ ...current, isGameOver: true }));
    setMessage('Round ended. Your score is ready.');
  }

  async function shareGame(resultMode: 'auto' | 'score' = 'auto') {
    setShareStatus('');
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    await shareChallenge({
      score: gameState.score,
      targetScore,
      durationSeconds,
      challengeTitle: shareTitle,
      subjectLabel: shareSubject,
      elapsedSeconds,
      challengeDate,
      categoryNames,
      resultMode: gameState.isGameOver ? 'score' : resultMode,
      href: location.href,
      shareNavigator: navigator,
      onMessage: setShareStatus,
      preferNativeShare: shouldPreferNativeShare({
        coarsePointer,
        maxTouchPoints: navigator.maxTouchPoints,
        userAgent: navigator.userAgent,
      }),
      logger: console,
    });
  }

  async function submitScore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (scoreSubmissionInFlightRef.current || isScoreSaved) return;

    scoreSubmissionInFlightRef.current = true;
    setIsScoreSubmitting(true);
    setScoreSubmitStatus('Saving...');
    let saved = false;
    try {
      const cleanName = playerName.trim();
      if (!communitySubmissionConfigured) {
        throw new Error('Score submission is unavailable.');
      }
      if (cleanName.length < 2) {
        throw new Error('Enter a name with at least 2 characters.');
      }

      let signedSession = sessionToken;
      if (!signedSession && sessionRequestRef.current) {
        signedSession = await sessionRequestRef.current;
      }
      if (
        !signedSession ||
        (sessionExpiresAt !== null && sessionExpiresAt < Date.now())
      ) {
        throw new Error('Start a new round before submitting a score.');
      }
      if (!scoreTurnstileToken) {
        throw new Error('Complete human verification before saving.');
      }

      const response = await fetch('/api/game/community', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'score',
          gameId,
          playerName: cleanName,
          guessedNames: gameState.guessedAnswers.map((answer) => answer.name),
          durationSeconds,
          sessionToken: signedSession,
          turnstileToken: scoreTurnstileToken,
        }),
      });
      const result = (await response.json()) as {
        ok: boolean;
        error?: { message?: string };
      };
      if (!response.ok || !result.ok) {
        throw new Error(result.error?.message ?? 'Score could not be saved.');
      }
      try {
        window.localStorage.setItem('name100:player-name', cleanName);
      } catch {
        // Saving the score does not depend on local storage.
      }
      saved = true;
      setIsScoreSaved(true);
      setScoreSubmitStatus('Score saved to the leaderboard.');
      await loadCommunity();
    } catch (error) {
      setScoreSubmitStatus(
        error instanceof Error ? error.message : 'Score could not be saved.'
      );
    } finally {
      scoreSubmissionInFlightRef.current = false;
      setIsScoreSubmitting(false);
      if (!saved) {
        setScoreTurnstileToken('');
        scoreTurnstileRef.current?.reset();
      }
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCommentSubmitStatus('Posting...');
    try {
      if (!communitySubmissionConfigured) {
        throw new Error('Comment submission is unavailable.');
      }
      if (playerName.trim().length < 2) {
        throw new Error('Enter a display name with at least 2 characters.');
      }
      if (!commentTurnstileToken) {
        throw new Error('Complete human verification before posting.');
      }

      const response = await fetch('/api/game/community', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'comment',
          gameId,
          displayName: playerName.trim(),
          message: commentMessage,
          turnstileToken: commentTurnstileToken,
        }),
      });
      const result = (await response.json()) as {
        ok: boolean;
        error?: { message?: string };
      };
      if (!response.ok || !result.ok) {
        throw new Error(
          result.error?.message ?? 'Comment could not be posted.'
        );
      }
      setCommentMessage('');
      setCommentSubmitStatus('Comment posted.');
      await loadCommunity();
    } catch (error) {
      setCommentSubmitStatus(
        error instanceof Error ? error.message : 'Comment could not be posted.'
      );
    } finally {
      setCommentTurnstileToken('');
      commentTurnstileRef.current?.reset();
    }
  }

  return (
    <section
      aria-label={ariaLabel}
      className="mx-auto flex w-full max-w-[1180px] flex-col gap-10"
    >
      <div className="flex min-h-[calc(100svh-12rem)] flex-col justify-between gap-10 pt-6 sm:pt-12">
        <div className="mx-auto flex w-full max-w-[920px] flex-col items-center">
          <p className="text-center font-mono text-[0.72rem] font-medium uppercase tracking-[0.22em] text-muted-foreground sm:text-xs">
            <span>{eyebrowPrompt}</span>
            <span className="mx-2 text-muted-foreground/50">—</span>
            <span className="text-primary">{eyebrowAction}</span>
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-5 flex w-full flex-col items-center sm:mt-7"
          >
            <label htmlFor={inputId} className="sr-only">
              Type a famous person&apos;s name
            </label>
            <div className="group relative w-full max-w-[780px]">
              <input
                ref={inputRef}
                id={inputId}
                name="answer"
                value={input}
                disabled={gameState.isGameOver}
                autoComplete="off"
                autoCapitalize="words"
                spellCheck={false}
                placeholder={placeholder}
                onChange={(event) => setInput(event.target.value)}
                className="w-full border-0 bg-transparent py-3 text-center font-serif text-3xl font-normal tracking-tight text-foreground caret-primary outline-none transition placeholder:text-foreground/30 disabled:cursor-not-allowed disabled:opacity-50 sm:text-4xl lg:text-[3rem]"
              />
              <div className="relative mx-auto mt-2 h-px w-full max-w-[540px] bg-border">
                <div className="mx-auto h-[2px] w-16 -translate-y-[0.5px] bg-primary transition-all duration-300 group-focus-within:w-44" />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-7">
              <button
                type="submit"
                disabled={gameState.isGameOver || !input.trim()}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-full px-6 font-mono text-xs font-semibold uppercase tracking-[0.18em] transition',
                  input.trim() && !gameState.isGameOver
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:brightness-110'
                    : 'bg-primary/25 text-foreground/45 cursor-not-allowed'
                )}
              >
                Submit ↵
              </button>

              {isStarted && !gameState.isGameOver ? (
                <button
                  type="button"
                  onClick={requestEndRound}
                  aria-label="End round and view score"
                  title="End round and view score"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border/80 bg-transparent px-4 font-mono text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
                >
                  <IconPlayerStop className="size-3.5" />
                  End Run
                </button>
              ) : null}

              {gameState.score > 0 ? (
                <button
                  type="button"
                  onClick={requestResetGame}
                  aria-label="Restart game"
                  title="Restart game"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border/80 bg-transparent px-3.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
                >
                  <IconRefresh className="size-3.5" />
                  Restart
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => void shareGame()}
                aria-label="Share challenge"
                title="Share challenge"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border/80 bg-transparent px-3.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
              >
                <IconShare className="size-3.5" />
                Share
              </button>
            </div>
          </form>

          {!gameState.isGameOver && shareStatus ? (
            <output className="mt-3 font-mono text-xs text-primary">
              {shareStatus}
            </output>
          ) : null}

          {!gameState.isGameOver && !lastRejectedGuess && message ? (
            <div
              aria-live="polite"
              className={cn(
                'mt-4 inline-flex items-center rounded-full border px-4 py-1.5 font-mono text-[0.72rem] font-medium tracking-[0.08em]',
                message.startsWith('Already guessed')
                  ? 'border-amber-500/40 bg-amber-500/12 text-amber-300'
                  : 'border-border/80 bg-card/70 text-muted-foreground'
              )}
            >
              {message}
            </div>
          ) : null}

          {gameState.isGameOver ? (
            <Card className="mt-8 w-full max-w-[780px] overflow-hidden rounded-2xl border border-primary/40 bg-card p-0 shadow-2xl ring-0">
              <div className="grid items-center gap-5 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent p-6 sm:grid-cols-[128px_1fr]">
                <div className="mx-auto aspect-[4/3] w-28 overflow-hidden rounded-xl border border-border bg-muted shadow-md sm:mx-0 sm:w-full">
                  <img
                    src="/images/trophy-celebration.jpg"
                    alt="Celebratory golden trophy illustration"
                    width={320}
                    height={240}
                    className="size-full object-cover"
                  />
                </div>
                <div>
                  <CardTitle className="flex flex-wrap items-center gap-2 font-serif text-2xl font-semibold text-foreground">
                    <IconTrophy className="size-5 text-primary" />
                    {getResultTitle(resultState)}: {gameState.score} /{' '}
                    {targetScore}
                  </CardTitle>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Share your score with friends or jump straight into another
                    edition below.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      onClick={() => resetGame(true)}
                      className="rounded-full font-mono text-xs font-semibold uppercase tracking-wider"
                    >
                      <IconRefresh data-icon="inline-start" />
                      Play again
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void shareGame('score')}
                      className="rounded-full font-mono text-xs font-semibold uppercase tracking-wider"
                    >
                      <IconShare data-icon="inline-start" />
                      Share score
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full font-mono text-xs font-semibold uppercase tracking-wider"
                      onClick={() => {
                        try {
                          saveScoreCard({
                            score: gameState.score,
                            targetScore,
                            elapsedSeconds,
                            title: shareTitle,
                            date: challengeDate,
                            categories: categoryNames,
                            url: `${location.origin}${location.pathname}`,
                          });
                          setImageStatus('Score image download started.');
                        } catch {
                          setImageStatus(
                            'Could not save the image. Please try again.'
                          );
                        }
                      }}
                    >
                      Save score image
                    </Button>
                  </div>
                  {shareStatus ? (
                    <output className="mt-2 block font-mono text-xs text-primary">
                      {shareStatus}
                    </output>
                  ) : null}
                  {imageStatus ? (
                    <output className="mt-1 block font-mono text-xs text-muted-foreground">
                      {imageStatus}
                    </output>
                  ) : null}
                </div>
              </div>

              <CardContent className="p-6">
                <div className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-background/60 px-4 py-3">
                    <span className="block font-mono text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Mode
                    </span>
                    <span className="mt-0.5 block font-semibold text-foreground">
                      {getModeDisplayLabel(gameId)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-background/60 px-4 py-3">
                    <span className="block font-mono text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Time used
                    </span>
                    <span className="mt-0.5 block font-mono font-semibold text-foreground">
                      {formatElapsedSeconds(elapsedSeconds)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-background/60 px-4 py-3">
                    <span className="block font-mono text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Remaining
                    </span>
                    <span className="mt-0.5 block font-mono font-semibold text-foreground">
                      {formatElapsedSeconds(gameState.remainingTime)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-border bg-background/50 p-4">
                  <p className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Keep playing — try another edition
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {gameId !== 'women' ? (
                      <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary"
                      >
                        <IconTrophy className="size-3.5 text-primary" />
                        Classic 100 Women
                      </Link>
                    ) : null}
                    {!gameId.startsWith('daily:') ? (
                      <Link
                        to="/challenge"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary"
                      >
                        <IconCalendarStats className="size-3.5 text-primary" />
                        Today&apos;s Daily 30
                      </Link>
                    ) : null}
                    {gameId !== 'men' ? (
                      <Link
                        to="/men"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary"
                      >
                        <IconUsers className="size-3.5 text-sky-400" />
                        Name 100 Men
                      </Link>
                    ) : null}
                    <Link
                      to={gameId === 'men' ? '/men/answers' : '/answers'}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary"
                    >
                      <IconListDetails className="size-3.5 text-amber-400" />
                      {gameId === 'men'
                        ? 'Full 100 Men List'
                        : 'Full 100 Women List'}
                    </Link>
                  </div>
                </div>

                {communitySubmissionConfigured ? (
                  <>
                    <form
                      onSubmit={(event) => void submitScore(event)}
                      className="mt-4 grid gap-3"
                    >
                      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                        <div>
                          <label htmlFor={playerNameId} className="sr-only">
                            Leaderboard name
                          </label>
                          <Input
                            id={playerNameId}
                            value={playerName}
                            disabled={isScoreSubmitting || isScoreSaved}
                            maxLength={24}
                            placeholder="Leaderboard name"
                            onChange={(event) =>
                              setPlayerName(event.target.value)
                            }
                          />
                        </div>
                        <Button
                          type="submit"
                          className="font-bold"
                          disabled={
                            !scoreTurnstileToken ||
                            isScoreSubmitting ||
                            isScoreSaved
                          }
                        >
                          <IconSend data-icon="inline-start" />
                          {isScoreSubmitting
                            ? 'Saving...'
                            : isScoreSaved
                              ? 'Score saved'
                              : 'Save score'}
                        </Button>
                      </div>
                      {turnstileSiteKey && !isScoreSaved ? (
                        <TurnstileWidget
                          ref={scoreTurnstileRef}
                          siteKey={turnstileSiteKey}
                          action="score"
                          onToken={setScoreTurnstileToken}
                        />
                      ) : null}
                    </form>
                    <p
                      className="mt-2 min-h-5 text-sm text-muted-foreground"
                      aria-live="polite"
                    >
                      {scoreSubmitStatus}
                    </p>
                  </>
                ) : null}

                <details className="mt-3 rounded-lg border border-border bg-background p-4">
                  <summary className="cursor-pointer text-sm font-bold">
                    Show missed answer examples
                  </summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {getMissedAnswerGroups(missedAnswers).map((group) => (
                      <div
                        key={group.category}
                        className="rounded-lg bg-muted p-3"
                      >
                        <h3 className="text-sm font-bold text-foreground">
                          {categoryLabels[group.category] ??
                            categoryLabels.other}
                        </h3>
                        <ul className="mt-2 grid gap-2 text-sm text-muted-foreground">
                          {group.answers.map((answer) => (
                            <li key={answer.id}>
                              <span className="font-semibold text-foreground">
                                {answer.name}
                              </span>
                              {answer.hint ? ` - ${answer.hint}` : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </details>
              </CardContent>
            </Card>
          ) : null}

          {displayedAnswers.length > 0 || lastRejectedGuess ? (
            <div className="mt-10 w-full">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Your Honor Roll · {gameState.score} Named
                </p>
                {displayedAnswers.length > 1 ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSortOrder('added')}
                      className={cn(
                        'rounded-full px-3.5 py-1 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.14em] transition',
                        sortOrder === 'added'
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                      )}
                    >
                      Order Added
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortOrder('az')}
                      className={cn(
                        'rounded-full px-3.5 py-1 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.14em] transition',
                        sortOrder === 'az'
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                      )}
                    >
                      A–Z
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {lastRejectedGuess && !gameState.isGameOver ? (
                  <div className="animate-in fade-in slide-in-from-top-1 rounded-xl border border-primary/50 bg-primary/8 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/15 text-primary">
                        <IconX className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-base font-medium text-foreground">
                          {lastRejectedGuess}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-primary">
                          {message || missText}
                        </p>
                      </div>
                    </div>
                    <details className="mt-3 border-t border-primary/20 pt-2.5 text-left">
                      <summary className="cursor-pointer font-mono text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-primary">
                        Report missing answer
                      </summary>
                      <form
                        className="mt-3 grid gap-2.5"
                        onSubmit={(event) => void submitMissingAnswer(event)}
                      >
                        <label
                          htmlFor={missingAnswerNameId}
                          className="grid gap-1 text-xs font-semibold"
                        >
                          Name
                          <Input
                            id={missingAnswerNameId}
                            value={lastRejectedGuess}
                            readOnly
                          />
                        </label>
                        <label
                          htmlFor={missingAnswerModeId}
                          className="grid gap-1 text-xs font-semibold"
                        >
                          Mode
                          <Input
                            id={missingAnswerModeId}
                            value={gameId}
                            readOnly
                          />
                        </label>
                        <Textarea
                          id={missingAnswerNoteId}
                          value={missingAnswerNote}
                          placeholder="Optional: suggested category or source link"
                          maxLength={280}
                          onChange={(event) =>
                            setMissingAnswerNote(event.target.value)
                          }
                        />
                        {turnstileSiteKey ? (
                          <TurnstileWidget
                            ref={missingAnswerTurnstileRef}
                            siteKey={turnstileSiteKey}
                            action="comment"
                            onToken={setMissingAnswerTurnstileToken}
                          />
                        ) : null}
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          disabled={
                            isMissingAnswerSubmitting ||
                            !communitySubmissionConfigured ||
                            !missingAnswerTurnstileToken
                          }
                        >
                          {isMissingAnswerSubmitting
                            ? 'Sending...'
                            : 'Send feedback'}
                        </Button>
                        <p className="min-h-4 text-xs text-muted-foreground">
                          {missingAnswerStatus ||
                            (!communitySubmissionConfigured
                              ? 'Feedback is temporarily unavailable.'
                              : '')}
                        </p>
                      </form>
                    </details>
                  </div>
                ) : null}

                {displayedAnswers.map(({ answer, orderIndex }) => {
                  const profile = wikiProfiles[answer.id];
                  const monogramStyle =
                    categoryMonogramStyles[answer.category] ??
                    categoryMonogramStyles.other;
                  return (
                    <article
                      key={answer.id}
                      className="animate-in fade-in zoom-in-95 flex items-center gap-3.5 rounded-xl border border-border bg-card/90 p-3.5 transition hover:border-primary/40"
                    >
                      <div
                        className={cn(
                          'relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border font-serif text-lg font-semibold',
                          monogramStyle
                        )}
                      >
                        <span>{getInitials(answer.name)}</span>
                        {profile?.thumbnail ? (
                          <img
                            src={profile.thumbnail}
                            alt={answer.name}
                            loading="lazy"
                            className="absolute inset-0 size-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate font-serif text-base font-semibold text-foreground">
                            {answer.name}
                          </h3>
                          <span className="shrink-0 font-mono text-[0.68rem] text-muted-foreground/70">
                            {orderIndex.toString().padStart(2, '0')}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {profile?.description ||
                            answer.hint ||
                            getCategoryLabel(answer, categoryContext)}
                        </p>
                        <p className="mt-1.5 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-primary/90">
                          {getCategoryLabel(answer, categoryContext)}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-center">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-muted-foreground/75">
                {message || (isStarted ? activeHint : idleHint)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-auto border-t border-border/70 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex items-baseline gap-4">
              <span className="font-serif text-5xl font-normal leading-none tabular-nums text-foreground sm:text-6xl">
                {gameState.score}
              </span>
              <div>
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
                  {remainingCount} TO GO
                </div>
                <div className="mt-0.5 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
                  REAL · CURATED · NO REPEATS
                </div>
              </div>
            </div>

            <div className="hidden flex-1 px-4 md:block">
              <Progress
                value={progress}
                aria-label="Game progress"
                className="gap-0 [&_[data-slot=progress-indicator]]:bg-primary [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-border"
              />
            </div>

            <div className="text-right">
              <div className="font-mono text-2xl font-medium leading-none tabular-nums text-foreground sm:text-3xl">
                {minutes}:{seconds}
              </div>
              <div className="mt-1 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
                TIME REMAINING
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="border-t border-border/70 pt-10">
        <div className="grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
          <Card className="overflow-hidden rounded-2xl border border-border bg-card/80 p-0 shadow-none ring-0">
            <CardHeader className="items-center border-b border-border/70 px-5 py-4">
              <CardTitle className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-foreground">
                <IconTrophy className="size-4 text-primary" />
                Leaderboard
              </CardTitle>
              <div className="mt-2 grid w-full grid-cols-2 rounded-full border border-border bg-background/60 p-1">
                {(['daily', 'all'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPeriod(value)}
                    className={cn(
                      'h-7 rounded-full font-mono text-[0.68rem] font-semibold uppercase tracking-[0.12em] transition-colors',
                      period === value
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {value === 'daily' ? 'Today' : 'All time'}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="px-5 py-3">
              {communityStatus === 'loading' ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Loading scores...
                </p>
              ) : null}
              {communityStatus === 'error' ? (
                <div className="py-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Scores are temporarily unavailable.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => void loadCommunity()}
                  >
                    Retry
                  </Button>
                </div>
              ) : null}
              {communityStatus === 'ready' &&
              community.leaderboard.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No scores yet. Finish a round to take the first spot.
                </p>
              ) : null}
              {community.leaderboard.map((row, index) => (
                <div
                  key={row.id}
                  className="grid grid-cols-[32px_1fr_auto] items-center gap-2 border-b border-border/60 px-1 py-2.5 text-sm last:border-b-0"
                >
                  <span
                    className={cn(
                      'font-mono text-xs font-bold text-muted-foreground',
                      index === 0 && 'text-primary'
                    )}
                  >
                    #{index + 1}
                  </span>
                  <span className="min-w-0 truncate font-medium text-foreground">
                    {row.playerName}
                  </span>
                  <span className="font-mono font-bold text-primary">
                    {row.score}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="rounded-2xl border border-border bg-card/60 p-6">
            <h2 className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-foreground">
              <IconMessage className="size-4 text-primary" />
              Community Wall
            </h2>
            <div className="mt-4 grid gap-6 md:grid-cols-[minmax(240px,0.85fr)_1.15fr]">
              <form
                onSubmit={(event) => void submitComment(event)}
                className="grid gap-3"
              >
                <label htmlFor={`${playerNameId}-comment`} className="sr-only">
                  Display name
                </label>
                <Input
                  id={`${playerNameId}-comment`}
                  value={playerName}
                  maxLength={24}
                  placeholder="Display name"
                  onChange={(event) => setPlayerName(event.target.value)}
                />
                <label htmlFor={commentId} className="sr-only">
                  Comment
                </label>
                <Textarea
                  id={commentId}
                  value={commentMessage}
                  maxLength={280}
                  placeholder="Leave a short note about your run"
                  onChange={(event) => setCommentMessage(event.target.value)}
                />
                {turnstileSiteKey ? (
                  <TurnstileWidget
                    ref={commentTurnstileRef}
                    siteKey={turnstileSiteKey}
                    action="comment"
                    onToken={setCommentTurnstileToken}
                  />
                ) : null}
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    {commentMessage.length}/280
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    className="rounded-full font-mono text-xs uppercase tracking-wider"
                    disabled={
                      !commentMessage.trim() ||
                      !communitySubmissionConfigured ||
                      !commentTurnstileToken
                    }
                  >
                    <IconSend data-icon="inline-start" />
                    Post
                  </Button>
                </div>
                <p
                  className="min-h-4 text-xs text-muted-foreground"
                  aria-live="polite"
                >
                  {commentSubmitStatus ||
                    (!communitySubmissionConfigured
                      ? 'Posting is temporarily unavailable.'
                      : '')}
                </p>
              </form>

              <div className="divide-y divide-border/60">
                {communityStatus === 'ready' &&
                community.comments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No notes yet.
                  </p>
                ) : null}
                {community.comments.map((comment) => (
                  <article key={comment.id} className="py-3.5 first:pt-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-foreground">
                        {comment.displayName}
                        {comment.score !== null ? (
                          <span className="ml-2 font-mono text-xs text-primary">
                            Score {comment.score}
                          </span>
                        ) : null}
                      </p>
                      <time className="font-mono text-[0.7rem] text-muted-foreground">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </time>
                    </div>
                    <p className="mt-1 break-words text-sm leading-6 text-muted-foreground">
                      {comment.message}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <AlertDialog
        open={isEndConfirmOpen && !gameState.isGameOver}
        onOpenChange={setIsEndConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End this round?</AlertDialogTitle>
            <AlertDialogDescription>
              Your current score will be final. The timer keeps running until
              you confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep playing</AlertDialogCancel>
            <AlertDialogAction onClick={endRound}>End round</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={isRestartConfirmOpen}
        onOpenChange={setIsRestartConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Restart and lose your {gameState.score} answers?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your current round progress will be cleared.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep playing</AlertDialogCancel>
            <AlertDialogAction onClick={() => resetGame(true)}>
              Restart
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function getModeDisplayLabel(gameId: string) {
  if (gameId === 'men') return 'Name 100 Men';
  if (gameId.startsWith('daily:')) return 'Daily 30 Challenge';
  if (gameId.startsWith('category:')) return 'Category Challenge';
  return 'Name 100 Women';
}

function getChallengeTitle(gameId: string) {
  if (gameId === 'men') return 'the Name 100 Men Challenge';
  if (gameId.startsWith('daily:')) return "today's Name 100 Daily Challenge";
  if (gameId.startsWith('category:')) return 'the Name 100 Category Challenge';
  return 'the Name 100 Challenge';
}

function getSubjectLabel(gameId: string) {
  if (gameId === 'men') return 'famous men';
  return 'famous women';
}

function getResultTitle(resultState: 'completed' | 'time-up' | 'ended') {
  if (resultState === 'completed') return 'Completed';
  if (resultState === 'time-up') return 'Time up';
  return 'Round ended';
}

function getCategoryLabel(answer: Answer, categoryContext: string[]) {
  const matchedCategory = [answer.category, ...(answer.categories ?? [])].find(
    (category) => categoryContext.includes(category)
  );

  return (
    categoryLabels[matchedCategory ?? answer.category] ?? categoryLabels.other
  );
}

function formatElapsedSeconds(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');

  return `${minutes}:${seconds}`;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts.at(-1)?.[0] ?? ''}`.toUpperCase();
}

function getMissedAnswerGroups(missedAnswers: Answer[]) {
  const groups = new Map<string, Answer[]>();

  for (const answer of missedAnswers) {
    if ((groups.get(answer.category)?.length ?? 0) >= 4) continue;
    groups.set(answer.category, [
      ...(groups.get(answer.category) ?? []),
      answer,
    ]);
  }

  return Array.from(groups, ([category, answers]) => ({
    category,
    answers,
  })).slice(0, 6);
}
