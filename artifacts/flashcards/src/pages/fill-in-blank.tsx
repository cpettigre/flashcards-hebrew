import { useState, useEffect } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ChevronRight,
  Loader2,
  PenLine,
  Languages,
} from "lucide-react";
import {
  useGetFillInBlankExercises,
  getGetFillInBlankExercisesQueryKey,
  useGetFillInBlankTranslation,
  useListPracticeLists,
  getListPracticeListsQueryKey,
  type FillInBlankExercise,
} from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const BINYAN_COLORS: Record<string, string> = {
  "PA'AL": "bg-blue-100 text-blue-800 border-blue-200",
  "PI'EL": "bg-purple-100 text-purple-800 border-purple-200",
  "HIF'IL": "bg-green-100 text-green-800 border-green-200",
  "NIF'AL": "bg-amber-100 text-amber-800 border-amber-200",
  "HITPA'EL": "bg-rose-100 text-rose-800 border-rose-200",
  "PU'AL": "bg-cyan-100 text-cyan-800 border-cyan-200",
  "HUF'AL": "bg-orange-100 text-orange-800 border-orange-200",
};

const COUNT_OPTIONS = [5, 10, 15, 20];

// Default per-binyan lists (binyanim that exist in the verb library).
const BINYAN_LISTS = ["PA'AL", "PI'EL", "HIF'IL", "HITPA'EL", "NIF'AL"];

const TENSE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "present", label: "Present" },
  { id: "past", label: "Past" },
  { id: "future", label: "Future" },
  { id: "imperative", label: "Imperative" },
  { id: "passivePresent", label: "Passive present" },
  { id: "passivePast", label: "Passive past" },
  { id: "passiveFuture", label: "Passive future" },
];

const DEFAULT_TENSES = ["present", "past", "future", "imperative"];

type SessionConfig = {
  listId: number | undefined;
  binyan: string | undefined;
  tenses: string[];
  count: number;
};

type ExerciseResult = {
  exercise: FillInBlankExercise;
  userAnswer: string;
  correct: boolean;
};

function SetupScreen({ onStart }: { onStart: (config: SessionConfig) => void }) {
  const { isAuthenticated } = useAuth();
  // Source is encoded as: "all" | `binyan:${binyan}` | `list:${id}`
  const [source, setSource] = useState("all");
  const [tenses, setTenses] = useState<string[]>(DEFAULT_TENSES);
  const [count, setCount] = useState(10);

  const { data: lists } = useListPracticeLists({
    query: { queryKey: getListPracticeListsQueryKey(), enabled: isAuthenticated },
  });

  const userLists = isAuthenticated && lists ? lists : [];

  // Logged-out users may only practise a binyan list (no "All verbs", no
  // personal lists) and only the default tenses (no passive). We derive the
  // effective values on every render so the UI is always valid regardless of
  // when auth resolves.
  const tenseOptions = isAuthenticated
    ? TENSE_OPTIONS
    : TENSE_OPTIONS.filter((t) => DEFAULT_TENSES.includes(t.id));

  const effectiveSource =
    isAuthenticated || source.startsWith("binyan:")
      ? source
      : `binyan:${BINYAN_LISTS[0]}`;

  const effectiveTenses = isAuthenticated
    ? tenses
    : tenses.filter((t) => DEFAULT_TENSES.includes(t));

  const toggleTense = (id: string) => {
    setTenses((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );
  };

  const handleStart = () => {
    let listId: number | undefined;
    let binyan: string | undefined;
    if (effectiveSource.startsWith("binyan:")) {
      binyan = effectiveSource.slice("binyan:".length);
    } else if (effectiveSource.startsWith("list:")) {
      listId = Number(effectiveSource.slice("list:".length));
    }
    onStart({ listId, binyan, tenses: effectiveTenses, count });
  };

  return (
    <div className="max-w-md mx-auto mt-12 space-y-8">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-2">
          <PenLine className="w-7 h-7 text-primary" />
        </div>
        <h2 className="text-2xl font-serif">Fill in the Blank</h2>
        <p className="text-muted-foreground text-sm">
          Read a Hebrew sentence and type the missing verb form.
        </p>
      </div>

      <div className="space-y-5 border rounded-xl p-5 bg-card">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Practice list</label>
          <Select value={effectiveSource} onValueChange={setSource}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {isAuthenticated && <SelectItem value="all">All verbs</SelectItem>}
              <SelectGroup>
                <SelectLabel>By binyan</SelectLabel>
                {BINYAN_LISTS.map((b) => (
                  <SelectItem key={b} value={`binyan:${b}`}>
                    {b}
                  </SelectItem>
                ))}
              </SelectGroup>
              {userLists.length > 0 && (
                <SelectGroup>
                  <SelectLabel>My lists</SelectLabel>
                  {userLists.map((list) => (
                    <SelectItem key={list.id} value={`list:${list.id}`}>
                      {list.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
          {!isAuthenticated && (
            <p className="text-xs text-muted-foreground">
              Sign in to practise all verbs, your own lists, and passive tenses.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Tenses</label>
          <div className="flex flex-wrap gap-2">
            {tenseOptions.map((t) => {
              const active = tenses.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleTense(t.id)}
                  aria-pressed={active}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-sm border transition-colors",
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-input hover:bg-accent",
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          {effectiveTenses.length === 0 && (
            <p className="text-xs text-destructive">Select at least one tense.</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Number of questions</label>
          <Select value={String(count)} onValueChange={(v) => setCount(Number(v))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COUNT_OPTIONS.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} questions
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button
        className="w-full gap-2"
        size="lg"
        disabled={effectiveTenses.length === 0}
        onClick={handleStart}
      >
        Start Practice
        <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
}

function ExerciseScreen({
  config,
  onComplete,
}: {
  config: SessionConfig;
  onComplete: (results: ExerciseResult[]) => void;
}) {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [showTranslation, setShowTranslation] = useState(false);
  // A per-session nonce so each new session fetches a fresh set of questions,
  // while keeping the current session's request cached and stable.
  const [sessionNonce] = useState(() => Date.now());
  // Freeze the exercises for the whole session so the question never changes
  // under the user mid-answer or mid-review (e.g. from a background refetch).
  const [frozenExercises, setFrozenExercises] = useState<
    FillInBlankExercise[] | null
  >(null);

  const params = {
    listId: config.listId,
    binyan: config.binyan,
    count: config.count,
    tenses: config.tenses.join(","),
  };

  const { data: exercises, isLoading, isError } = useGetFillInBlankExercises(
    params,
    {
      query: {
        queryKey: [...getGetFillInBlankExercisesQueryKey(params), sessionNonce],
        staleTime: Infinity,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchOnMount: false,
      },
    },
  );

  useEffect(() => {
    if (exercises && !frozenExercises) {
      setFrozenExercises(exercises);
    }
  }, [exercises, frozenExercises]);

  const currentExercise = frozenExercises?.[currentIndex];

  const { data: translationData, isLoading: isTranslationLoading } =
    useGetFillInBlankTranslation(
      {
        verbId: currentExercise?.verbId ?? 0,
        conjugationKey: currentExercise?.conjugationKey ?? "",
      },
      { query: { enabled: showTranslation && !!currentExercise, staleTime: Infinity } },
    );

  // Until the session's exercises are frozen, reflect the fetch state.
  if (!frozenExercises) {
    if (isError) {
      return (
        <div className="text-center py-24 space-y-4">
          <p className="text-muted-foreground">
            Failed to load exercises. Please try again.
          </p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm">Generating sentences with AI…</p>
      </div>
    );
  }

  if (frozenExercises.length === 0) {
    return (
      <div className="text-center py-24 space-y-4">
        <p className="text-muted-foreground">
          No exercises match this list and tense selection. Try different
          tenses or another list.
        </p>
        <Link href="/verbs">
          <Button variant="outline">Back to Verbs</Button>
        </Link>
      </div>
    );
  }

  const exercise = frozenExercises[currentIndex];
  const total = frozenExercises.length;

  const normalise = (s: string) => s.trim().replace(/[^\u05D0-\u05EAa-zA-Z0-9]/g, "").toLowerCase();
  const isCorrect = normalise(input) === normalise(exercise.answer);

  const handleSubmit = () => {
    if (!input.trim()) return;
    setSubmitted(true);
  };

  const handleNext = () => {
    const newResults = [
      ...results,
      { exercise, userAnswer: input.trim(), correct: isCorrect },
    ];
    if (currentIndex + 1 >= total) {
      onComplete(newResults);
    } else {
      setResults(newResults);
      setCurrentIndex((i) => i + 1);
      setInput("");
      setSubmitted(false);
      setShowTranslation(false);
    }
  };

  const parts = exercise.sentence.split("_______");
  const before = parts[0] ?? "";
  const after = parts[1] ?? "";

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Question {currentIndex + 1} of {total}
        </span>
        <span>
          {results.filter((r) => r.correct).length} correct so far
        </span>
      </div>

      <div className="w-full bg-muted rounded-full h-1.5">
        <div
          className="bg-primary h-1.5 rounded-full transition-all"
          style={{ width: `${((currentIndex) / total) * 100}%` }}
        />
      </div>

      <div className="border rounded-xl p-6 space-y-5 bg-card">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-3" dir="rtl">
              <span className="text-2xl font-bold tracking-wide" dir="rtl">
                {exercise.root}
              </span>
              <span className="text-base text-muted-foreground font-serif" dir="rtl">
                {exercise.infinitive}
              </span>
            </div>
            <span className="text-xs text-muted-foreground ltr shrink-0 self-center" dir="ltr">
              {exercise.infinitivePlain}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span
              className={`text-xs px-2 py-0.5 rounded-full border font-medium ${BINYAN_COLORS[exercise.binyan] ?? "bg-secondary"}`}
            >
              {exercise.binyan}
            </span>
            <span className="text-xs text-muted-foreground">{exercise.formLabel}</span>
          </div>
        </div>

        <div
          className="text-2xl leading-relaxed text-right font-serif"
          dir="rtl"
        >
          {before}
          {submitted ? (
            <span
              className={`inline-block px-1 rounded font-bold ${
                isCorrect
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800 line-through"
              }`}
            >
              {exercise.answer}
            </span>
          ) : (
            <span className="inline-block w-28 border-b-2 border-primary align-bottom mx-1" />
          )}
          {after}
        </div>

        {submitted && !isCorrect && (
          <div className="text-right text-sm text-muted-foreground" dir="rtl">
            You wrote:{" "}
            <span className="font-mono text-destructive">{input.trim()}</span>
          </div>
        )}

        <div className="border-t pt-3">
          {!showTranslation ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground gap-1.5 h-7 px-2"
              onClick={() => setShowTranslation(true)}
            >
              <Languages className="w-3.5 h-3.5" />
              Show translation
            </Button>
          ) : isTranslationLoading ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground py-0.5 px-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Translating…
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic px-2" dir="ltr">
              {translationData?.translation ?? "Translation unavailable"}
            </p>
          )}
        </div>
      </div>

      {!submitted ? (
        <div className="space-y-3">
          <Input
            dir="rtl"
            className="text-right text-lg font-mono h-12"
            placeholder="Type the missing verb…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSubmit();
            }}
            autoFocus
          />
          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={!input.trim()}
          >
            Check Answer
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div
            className={`flex items-center gap-3 p-4 rounded-lg border ${
              isCorrect
                ? "bg-green-50 border-green-200 text-green-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0" />
            )}
            <div className="flex-1">
              <p className="font-medium">
                {isCorrect ? "Correct!" : "Not quite"}
              </p>
              {!isCorrect && (
                <p className="text-sm mt-0.5">
                  The correct form is{" "}
                  <span className="font-mono font-bold" dir="rtl">
                    {exercise.answer}
                  </span>
                </p>
              )}
            </div>
          </div>
          <Button className="w-full gap-2" onClick={handleNext}>
            {currentIndex + 1 < total ? (
              <>
                Next <ChevronRight className="w-4 h-4" />
              </>
            ) : (
              "See Results"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

function ResultsScreen({
  results,
  onReplay,
}: {
  results: ExerciseResult[];
  onReplay: () => void;
}) {
  const correct = results.filter((r) => r.correct).length;
  const total = results.length;
  const pct = Math.round((correct / total) * 100);

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="text-center space-y-2 py-4">
        <div
          className={`text-5xl font-bold ${
            pct >= 80
              ? "text-green-600"
              : pct >= 50
              ? "text-amber-600"
              : "text-red-600"
          }`}
        >
          {correct}/{total}
        </div>
        <p className="text-muted-foreground">
          {pct}% correct
          {pct === 100
            ? " — perfect score! 🎉"
            : pct >= 80
            ? " — great work!"
            : pct >= 50
            ? " — keep practising!"
            : " — review the verbs and try again."}
        </p>
      </div>

      <div className="space-y-2">
        {results.map((r, i) => (
          <div
            key={i}
            className={`flex items-start gap-3 p-3 rounded-lg border text-sm ${
              r.correct
                ? "bg-green-50 border-green-100"
                : "bg-red-50 border-red-100"
            }`}
          >
            {r.correct ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-xs text-muted-foreground font-mono" dir="rtl">
                  {r.exercise.root}
                </span>
                <span className="text-xs text-muted-foreground">{r.exercise.formLabel}</span>
              </div>
              <div className="text-right font-serif" dir="rtl">
                {r.exercise.sentence.replace("_______", r.exercise.answer)}
              </div>
              {!r.correct && (
                <p className="text-xs text-muted-foreground mt-1">
                  You wrote:{" "}
                  <span className="font-mono text-red-700" dir="rtl">
                    {r.userAnswer}
                  </span>
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <Button variant="outline" className="flex-1 gap-2" onClick={onReplay}>
          <RotateCcw className="w-4 h-4" />
          Play Again
        </Button>
        <Link href="/verbs" className="flex-1">
          <Button variant="outline" className="w-full">
            Back to Verbs
          </Button>
        </Link>
      </div>
    </div>
  );
}

type Stage = "setup" | "exercise" | "results";

export function FillInBlank() {
  const [stage, setStage] = useState<Stage>("setup");
  const [config, setConfig] = useState<SessionConfig>({
    listId: undefined,
    binyan: undefined,
    tenses: DEFAULT_TENSES,
    count: 10,
  });
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [sessionKey, setSessionKey] = useState(0);

  const handleStart = (c: SessionConfig) => {
    setConfig(c);
    setSessionKey((k) => k + 1);
    setStage("exercise");
  };

  const handleComplete = (r: ExerciseResult[]) => {
    setResults(r);
    setStage("results");
  };

  const handleReplay = () => {
    setStage("setup");
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/verbs">
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="w-4 h-4" />
              Verbs
            </Button>
          </Link>
          {stage !== "setup" && (
            <span className="text-muted-foreground text-sm">Fill in the Blank</span>
          )}
        </div>

        {stage === "setup" && <SetupScreen onStart={handleStart} />}
        {stage === "exercise" && (
          <ExerciseScreen
            key={sessionKey}
            config={config}
            onComplete={handleComplete}
          />
        )}
        {stage === "results" && (
          <ResultsScreen results={results} onReplay={handleReplay} />
        )}
      </div>
    </Layout>
  );
}
