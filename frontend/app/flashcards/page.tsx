// app/flashcards/page.tsx
'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Layers, Zap, ChevronLeft, ChevronRight, RotateCcw,
  CheckCircle, XCircle, Clock, TrendingUp, Loader2, Sparkles
} from 'lucide-react';
import { flashcardsApi, documentsApi } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

type StudyMode = 'browse' | 'study';

export default function FlashcardsPage() {
  const [view, setView] = useState<'sets' | 'study'>('sets');
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const [studyMode, setStudyMode] = useState<StudyMode>('browse');
  const [showGenerator, setShowGenerator] = useState(false);

  const { data: sets, isLoading } = useQuery({
    queryKey: ['flashcard-sets'],
    queryFn: flashcardsApi.getSets,
  });

  const startStudy = (setId: string, mode: StudyMode) => {
    setActiveSetId(setId);
    setStudyMode(mode);
    setView('study');
  };

  if (view === 'study' && activeSetId) {
    return (
      <StudySession
        setId={activeSetId}
        mode={studyMode}
        onBack={() => { setView('sets'); setActiveSetId(null); }}
      />
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Flashcards</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Spaced repetition for better retention</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowGenerator(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground
                       text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
          >
            <Sparkles className="h-4 w-4" />
            Generate with AI
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-44 rounded-2xl shimmer" />)}
        </div>
      ) : sets?.length === 0 ? (
        <EmptyFlashcards onGenerate={() => setShowGenerator(true)} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sets?.map((set: any) => (
            <FlashcardSetCard
              key={set.id}
              set={set}
              onStudy={(mode) => startStudy(set.id, mode)}
            />
          ))}
        </div>
      )}

      {showGenerator && (
        <GenerateModal onClose={() => setShowGenerator(false)} />
      )}
    </div>
  );
}

function FlashcardSetCard({ set, onStudy }: { set: any; onStudy: (mode: StudyMode) => void }) {
  const dueCount = set.cards?.filter((c: any) => new Date(c.nextReviewAt) <= new Date()).length ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group p-5 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm
                 hover:border-border hover:shadow-lg hover:shadow-black/5 transition-all duration-200
                 hover:-translate-y-0.5 flex flex-col"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20
                        flex items-center justify-center">
          <Layers className="h-5 w-5 text-purple-400" />
        </div>
        {dueCount > 0 && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20">
            <Clock className="h-3 w-3 text-orange-400" />
            <span className="text-[11px] text-orange-400 font-medium">{dueCount} due</span>
          </div>
        )}
      </div>

      <div className="flex-1">
        <h3 className="font-semibold text-sm mb-1">{set.title}</h3>
        {set.subject && <p className="text-xs text-muted-foreground mb-2">{set.subject}</p>}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>{set._count?.cards ?? 0} cards</span>
          {set._count?.cards > 0 && (
            <>
              <span>·</span>
              <div className="flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                <span>Learning</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={() => onStudy('browse')}
          className="flex-1 py-2 rounded-xl border border-border/50 text-xs font-medium
                     hover:bg-accent/50 transition-colors"
        >
          Browse
        </button>
        <button
          onClick={() => onStudy('study')}
          className={cn(
            'flex-1 py-2 rounded-xl text-xs font-medium transition-colors',
            dueCount > 0
              ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20'
              : 'bg-muted text-muted-foreground hover:bg-accent'
          )}
        >
          {dueCount > 0 ? `Study (${dueCount})` : 'Study'}
        </button>
      </div>
    </motion.div>
  );
}

function StudySession({ setId, mode, onBack }: { setId: string; mode: StudyMode; onBack: () => void }) {
  const qc = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionResults, setSessionResults] = useState<{ correct: number; incorrect: number }>({ correct: 0, incorrect: 0 });
  const [completed, setCompleted] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right'>('right');

  const { data: cards, isLoading } = useQuery({
    queryKey: ['flashcard-cards', setId, mode],
    queryFn: () => flashcardsApi.getCards(setId, mode === 'study' ? 'due' : undefined),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ cardId, quality }: { cardId: string; quality: number }) =>
      flashcardsApi.review(setId, cardId, quality),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flashcard-sets'] }),
  });

  const handleReview = async (quality: number) => {
    if (!cards) return;
    const card = cards[currentIndex];
    if (mode === 'study') {
      await reviewMutation.mutateAsync({ cardId: card.id, quality });
    }

    if (quality >= 3) setSessionResults(r => ({ ...r, correct: r.correct + 1 }));
    else setSessionResults(r => ({ ...r, incorrect: r.incorrect + 1 }));

    setDirection(quality >= 3 ? 'right' : 'left');

    if (currentIndex < cards.length - 1) {
      setTimeout(() => {
        setFlipped(false);
        setCurrentIndex(i => i + 1);
      }, 300);
    } else {
      setCompleted(true);
    }
  };

  const handleNext = () => {
    if (!cards || currentIndex >= cards.length - 1) return;
    setDirection('right');
    setFlipped(false);
    setCurrentIndex(i => i + 1);
  };

  const handlePrev = () => {
    if (currentIndex === 0) return;
    setDirection('left');
    setFlipped(false);
    setCurrentIndex(i => i - 1);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!cards?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-6">
        <CheckCircle className="h-12 w-12 text-emerald-400" />
        <div className="text-center">
          <h3 className="text-lg font-semibold">All caught up!</h3>
          <p className="text-sm text-muted-foreground mt-1">No cards due for review right now.</p>
        </div>
        <button onClick={onBack} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium">
          Back to Sets
        </button>
      </div>
    );
  }

  if (completed) {
    const total = sessionResults.correct + sessionResults.incorrect;
    const accuracy = total > 0 ? Math.round((sessionResults.correct / total) * 100) : 0;
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 p-6">
        <motion.div
          initial={{ scale: 0 }} animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="h-20 w-20 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20
                     border-2 border-emerald-500/30 flex items-center justify-center"
        >
          <span className="text-2xl font-bold text-emerald-400">{accuracy}%</span>
        </motion.div>
        <div className="text-center">
          <h3 className="text-xl font-bold">Session Complete!</h3>
          <p className="text-muted-foreground text-sm mt-1">
            {sessionResults.correct} correct · {sessionResults.incorrect} incorrect
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => { setCurrentIndex(0); setFlipped(false); setCompleted(false); setSessionResults({ correct: 0, incorrect: 0 }); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm font-medium hover:bg-accent transition-colors"
          >
            <RotateCcw className="h-4 w-4" /> Retry
          </button>
          <button onClick={onBack} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
            Done
          </button>
        </div>
      </div>
    );
  }

  const card = cards[currentIndex];
  const progress = ((currentIndex + 1) / cards.length) * 100;

  return (
    <div className="flex flex-col h-full p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-accent transition-colors">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>{currentIndex + 1} / {cards.length}</span>
            <span>{sessionResults.correct} correct</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
              className="h-full bg-primary rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Card */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-lg perspective" onClick={() => setFlipped(!flipped)}>
          <div className={cn('flip-card relative w-full', flipped && 'flipped')} style={{ height: 280 }}>
            {/* Front */}
            <div className="flip-card-face absolute inset-0 rounded-3xl border border-border/50 bg-card/80
                            backdrop-blur-sm flex flex-col items-center justify-center p-8 cursor-pointer
                            hover:border-border transition-colors shadow-xl">
              <div className="text-[11px] text-muted-foreground mb-4 uppercase tracking-widest font-medium">Question</div>
              <p className="text-xl font-semibold text-center leading-relaxed">{card.front}</p>
              <div className="absolute bottom-4 text-xs text-muted-foreground/50">Click to reveal answer</div>
            </div>

            {/* Back */}
            <div className="flip-card-face flip-card-back absolute inset-0 rounded-3xl border border-primary/20
                            bg-gradient-to-br from-primary/5 to-purple-500/5 backdrop-blur-sm
                            flex flex-col items-center justify-center p-8 cursor-pointer shadow-xl">
              <div className="text-[11px] text-primary mb-4 uppercase tracking-widest font-medium">Answer</div>
              <p className="text-lg text-center leading-relaxed">{card.back}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6">
        {flipped && mode === 'study' ? (
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => handleReview(1)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20
                         text-red-400 text-sm font-medium hover:bg-red-500/20 transition-colors"
            >
              <XCircle className="h-4 w-4" /> Didn't Know
            </button>
            <button
              onClick={() => handleReview(3)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-yellow-500/10 border border-yellow-500/20
                         text-yellow-400 text-sm font-medium hover:bg-yellow-500/20 transition-colors"
            >
              Hard
            </button>
            <button
              onClick={() => handleReview(5)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20
                         text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 transition-colors"
            >
              <CheckCircle className="h-4 w-4" /> Got It!
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="flex items-center gap-1 px-4 py-2 rounded-xl border border-border/50 text-sm
                         hover:bg-accent/50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            {!flipped ? (
              <button
                onClick={() => setFlipped(true)}
                className="px-6 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium
                           hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
              >
                Reveal Answer
              </button>
            ) : (
              <button
                onClick={handleNext}
                disabled={currentIndex >= cards.length - 1}
                className="flex items-center gap-1 px-4 py-2 rounded-xl bg-primary text-primary-foreground
                           text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function GenerateModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [selectedDoc, setSelectedDoc] = useState('');
  const [count, setCount] = useState(15);
  const [generating, setGenerating] = useState(false);

  const { data: documents } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list });

  const handleGenerate = async () => {
    if (!selectedDoc) return toast.error('Select a document first');
    setGenerating(true);
    try {
      await flashcardsApi.generate({ documentId: selectedDoc, count });
      qc.invalidateQueries({ queryKey: ['flashcard-sets'] });
      toast.success('Flashcards generated!');
      onClose();
    } catch {
      toast.error('Failed to generate flashcards');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-base font-semibold">Generate Flashcards</h3>
            <p className="text-xs text-muted-foreground">AI creates cards from your notes</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Select Document</label>
            <select
              value={selectedDoc}
              onChange={e => setSelectedDoc(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm outline-none
                         focus:border-primary/50 transition-colors"
            >
              <option value="">Choose a document...</option>
              {documents?.documents?.filter((d: any) => d.status === 'COMPLETED').map((d: any) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Number of cards: {count}
            </label>
            <input
              type="range" min={5} max={50} step={5} value={count}
              onChange={e => setCount(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>5</span><span>50</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm hover:bg-accent transition-colors">
            Cancel
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating || !selectedDoc}
            className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium
                       hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : 'Generate'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function EmptyFlashcards({ onGenerate }: { onGenerate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-16 w-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-4">
        <Layers className="h-8 w-8 text-purple-400" />
      </div>
      <h3 className="text-lg font-semibold mb-2">No flashcard sets yet</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        Upload your notes and let AI generate flashcards automatically, or create them manually.
      </p>
      <button
        onClick={onGenerate}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
      >
        <Sparkles className="h-4 w-4" /> Generate with AI
      </button>
    </div>
  );
}
