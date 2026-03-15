// app/quizzes/page.tsx
'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BrainCircuit, Sparkles, ChevronRight, CheckCircle, XCircle,
  Clock, Trophy, Loader2, X, RotateCcw, Award
} from 'lucide-react';
import { quizzesApi, documentsApi } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

type QuizView = 'list' | 'taking' | 'results';

export default function QuizzesPage() {
  const [view, setView] = useState<QuizView>('list');
  const [activeQuiz, setActiveQuiz] = useState<any>(null);
  const [results, setResults] = useState<any>(null);
  const [showGenerator, setShowGenerator] = useState(false);

  const { data: quizzes, isLoading } = useQuery({
    queryKey: ['quizzes'],
    queryFn: quizzesApi.list,
  });

  if (view === 'taking' && activeQuiz) {
    return <QuizTaker quiz={activeQuiz} onFinish={(r) => { setResults(r); setView('results'); }} onExit={() => { setView('list'); setActiveQuiz(null); }} />;
  }

  if (view === 'results' && results) {
    return <QuizResults results={results} onRetry={() => setView('taking')} onBack={() => { setView('list'); setActiveQuiz(null); setResults(null); }} />;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Quizzes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Test your knowledge</p>
        </div>
        <button
          onClick={() => setShowGenerator(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
        >
          <Sparkles className="h-4 w-4" /> Generate Quiz
        </button>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-44 rounded-2xl shimmer" />)}
        </div>
      ) : quizzes?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <BrainCircuit className="h-12 w-12 text-muted-foreground/30 mb-3" />
          <h3 className="text-base font-semibold mb-1">No quizzes yet</h3>
          <p className="text-sm text-muted-foreground mb-4">Generate a quiz from your notes</p>
          <button onClick={() => setShowGenerator(true)} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium">Create Quiz</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quizzes?.map((quiz: any) => {
            const lastAttempt = quiz.attempts?.[0];
            const DIFF_COLORS: Record<string, string> = { EASY: 'text-emerald-400 bg-emerald-500/10', MEDIUM: 'text-yellow-400 bg-yellow-500/10', HARD: 'text-red-400 bg-red-500/10' };
            return (
              <motion.div key={quiz.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="p-5 rounded-2xl border border-border/50 bg-card/50 hover:border-border hover:shadow-lg hover:shadow-black/5 transition-all hover:-translate-y-0.5 flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
                    <BrainCircuit className="h-5 w-5 text-emerald-400" />
                  </div>
                  <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium', DIFF_COLORS[quiz.difficulty])}>
                    {quiz.difficulty.toLowerCase()}
                  </span>
                </div>
                <h3 className="font-semibold text-sm mb-1 flex-1">{quiz.title}</h3>
                <div className="text-xs text-muted-foreground mb-3 space-y-0.5">
                  <div>{quiz._count?.questions ?? 0} questions · {quiz._count?.attempts ?? 0} attempts</div>
                  {lastAttempt && <div className="flex items-center gap-1"><Trophy className="h-3 w-3 text-yellow-400" />Best: {Math.round(lastAttempt.percentage)}%</div>}
                </div>
                <button
                  onClick={() => { setActiveQuiz(quiz); setView('taking'); }}
                  className="w-full py-2 rounded-xl bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
                >
                  {quiz._count?.attempts > 0 ? 'Retake Quiz' : 'Start Quiz'}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}

      {showGenerator && <QuizGeneratorModal onClose={() => setShowGenerator(false)} />}
    </div>
  );
}

function QuizTaker({ quiz, onFinish, onExit }: { quiz: any; onFinish: (results: any) => void; onExit: () => void }) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startTime] = useState(Date.now());
  const [submitting, setSubmitting] = useState(false);

  const { data: fullQuiz, isLoading } = useQuery({
    queryKey: ['quiz', quiz.id],
    queryFn: () => quizzesApi.get(quiz.id),
    onSuccess: (data: any) => setQuestions(data.questions || []),
  } as any);

  const currentQuestion = questions[currentQ];
  const progress = questions.length > 0 ? ((currentQ + 1) / questions.length) * 100 : 0;

  const handleAnswer = (answer: string) => {
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: answer }));
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) setCurrentQ(q => q + 1);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const timeTaken = Math.floor((Date.now() - startTime) / 1000);
      const answerArray = Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer }));
      const results = await quizzesApi.submit(quiz.id, { answers: answerArray, timeTaken });
      onFinish(results);
    } catch { toast.error('Failed to submit quiz'); }
    finally { setSubmitting(false); }
  };

  if (isLoading) return <div className="flex items-center justify-center h-full"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  if (!currentQuestion) return null;

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto p-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onExit} className="p-2 rounded-xl hover:bg-accent transition-colors"><X className="h-4 w-4" /></button>
        <div className="flex-1">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>{currentQ + 1} / {questions.length}</span>
            <span>{Object.keys(answers).length} answered</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div animate={{ width: `${progress}%` }} className="h-full bg-primary rounded-full" />
          </div>
        </div>
      </div>

      <motion.div key={currentQ} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex-1">
        <div className="mb-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">{currentQuestion.type.replace('_', ' ')}</span>
        </div>
        <h2 className="text-lg font-semibold mb-6 leading-relaxed">{currentQuestion.question}</h2>

        {currentQuestion.type === 'MCQ' && (
          <div className="space-y-2">
            {currentQuestion.options?.map((opt: any) => (
              <button
                key={opt.id}
                onClick={() => handleAnswer(opt.id)}
                className={cn(
                  'w-full flex items-center gap-3 p-3.5 rounded-xl border text-sm text-left transition-all',
                  answers[currentQuestion.id] === opt.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border/50 hover:border-border hover:bg-accent/30'
                )}
              >
                <span className={cn('h-6 w-6 rounded-lg border text-xs font-semibold flex items-center justify-center shrink-0',
                  answers[currentQuestion.id] === opt.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border'
                )}>{opt.id}</span>
                {opt.text}
              </button>
            ))}
          </div>
        )}

        {currentQuestion.type === 'TRUE_FALSE' && (
          <div className="flex gap-3">
            {['true', 'false'].map((opt) => (
              <button
                key={opt}
                onClick={() => handleAnswer(opt)}
                className={cn(
                  'flex-1 py-3 rounded-xl border text-sm font-medium transition-all capitalize',
                  answers[currentQuestion.id] === opt ? 'border-primary bg-primary/10 text-primary' : 'border-border/50 hover:border-border'
                )}
              >{opt}</button>
            ))}
          </div>
        )}

        {currentQuestion.type === 'SHORT_ANSWER' && (
          <textarea
            value={answers[currentQuestion.id] || ''}
            onChange={e => handleAnswer(e.target.value)}
            placeholder="Type your answer..."
            rows={4}
            className="w-full bg-muted/50 border border-border/50 rounded-xl p-3 text-sm resize-none outline-none focus:border-primary/50 transition-colors"
          />
        )}
      </motion.div>

      <div className="flex gap-3 mt-6">
        {currentQ > 0 && (
          <button onClick={() => setCurrentQ(q => q - 1)} className="px-4 py-2.5 rounded-xl border border-border text-sm hover:bg-accent transition-colors">
            Back
          </button>
        )}
        {currentQ < questions.length - 1 ? (
          <button
            onClick={handleNext}
            disabled={!answers[currentQuestion.id]}
            className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting || Object.keys(answers).length < questions.length}
            className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
            Submit Quiz
          </button>
        )}
      </div>
    </div>
  );
}

function QuizResults({ results, onRetry, onBack }: any) {
  const { score, maxScore, percentage, graded } = results;
  const passed = percentage >= 60;

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto p-6 overflow-y-auto">
      <div className="text-center mb-8">
        <motion.div
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}
          className={cn('h-20 w-20 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl font-bold',
            passed ? 'bg-emerald-500/20 border-2 border-emerald-500/30 text-emerald-400' : 'bg-red-500/20 border-2 border-red-500/30 text-red-400'
          )}
        >
          {Math.round(percentage)}%
        </motion.div>
        <h2 className="text-xl font-bold">{passed ? '🎉 Great job!' : 'Keep practicing!'}</h2>
        <p className="text-muted-foreground text-sm mt-1">{score} / {maxScore} correct</p>
      </div>

      <div className="space-y-3 mb-6">
        {graded?.map((item: any, i: number) => (
          <div key={i} className={cn('p-4 rounded-xl border', item.isCorrect ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5')}>
            <div className="flex items-start gap-2 mb-2">
              {item.isCorrect ? <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />}
              <p className="text-sm font-medium">{item.answer}</p>
            </div>
            {!item.isCorrect && (
              <div className="ml-6 text-xs text-muted-foreground">
                <span className="text-emerald-400 font-medium">Correct: {item.correctAnswer}</span>
                {item.explanation && <p className="mt-1">{item.explanation}</p>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button onClick={onRetry} className="flex-1 py-2.5 rounded-xl border border-border text-sm hover:bg-accent transition-colors flex items-center justify-center gap-2">
          <RotateCcw className="h-4 w-4" /> Retry
        </button>
        <button onClick={onBack} className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          Done
        </button>
      </div>
    </div>
  );
}

function QuizGeneratorModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [selectedDoc, setSelectedDoc] = useState('');
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [types, setTypes] = useState(['MCQ', 'TRUE_FALSE']);
  const [generating, setGenerating] = useState(false);
  const { data: documents } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list });

  const toggleType = (t: string) => setTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);

  const handleGenerate = async () => {
    if (!selectedDoc) return toast.error('Select a document');
    if (!types.length) return toast.error('Select at least one question type');
    setGenerating(true);
    try {
      await quizzesApi.generate({ documentId: selectedDoc, count, difficulty, types });
      qc.invalidateQueries({ queryKey: ['quizzes'] });
      toast.success('Quiz generated!');
      onClose();
    } catch { toast.error('Failed to generate quiz'); }
    finally { setGenerating(false); }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }} animate={{ scale: 1 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl p-6"
      >
        <h3 className="text-base font-semibold mb-5">Generate Quiz with AI</h3>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Source Document</label>
            <select value={selectedDoc} onChange={e => setSelectedDoc(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary/50">
              <option value="">Select document...</option>
              {documents?.documents?.filter((d: any) => d.status === 'COMPLETED').map((d: any) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Difficulty</label>
            <div className="flex gap-2">
              {['EASY', 'MEDIUM', 'HARD'].map(d => (
                <button key={d} onClick={() => setDifficulty(d)}
                  className={cn('flex-1 py-2 rounded-xl border text-xs font-medium transition-colors capitalize',
                    difficulty === d ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent'
                  )}>{d.toLowerCase()}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Question Types</label>
            <div className="flex gap-2 flex-wrap">
              {[['MCQ', 'Multiple Choice'], ['TRUE_FALSE', 'True/False'], ['SHORT_ANSWER', 'Short Answer']].map(([val, label]) => (
                <button key={val} onClick={() => toggleType(val)}
                  className={cn('px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors',
                    types.includes(val) ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent'
                  )}>{label}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Questions: {count}</label>
            <input type="range" min={5} max={30} step={5} value={count} onChange={e => setCount(Number(e.target.value))} className="w-full accent-primary" />
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm hover:bg-accent transition-colors">Cancel</button>
          <button onClick={handleGenerate} disabled={generating || !selectedDoc}
            className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : 'Generate'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
