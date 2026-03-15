// app/planner/page.tsx
'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays, Plus, Sparkles, CheckCircle, Clock, Loader2,
  Trash2, X, ChevronLeft, ChevronRight, BookOpen, Target
} from 'lucide-react';
import { plannerApi } from '@/lib/api/client';
import { format, startOfWeek, addDays, isSameDay, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const SUBJECT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'
];

export default function PlannerPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);

  const { data: plans, isLoading } = useQuery({
    queryKey: ['study-plans'],
    queryFn: plannerApi.getPlans,
  });

  const completeMutation = useMutation({
    mutationFn: plannerApi.completeSession,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['study-plans', activePlanId] }),
  });

  const activePlan = plans?.find((p: any) => p.id === activePlanId) || plans?.[0];

  const weekStart = addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), weekOffset * 7);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const { data: planDetails } = useQuery({
    queryKey: ['study-plan', activePlan?.id],
    queryFn: () => plannerApi.getPlan(activePlan!.id),
    enabled: !!activePlan?.id,
  });

  const sessionsByDate: Record<string, any[]> = {};
  planDetails?.sessions?.forEach((session: any) => {
    const key = format(parseISO(session.date), 'yyyy-MM-dd');
    if (!sessionsByDate[key]) sessionsByDate[key] = [];
    sessionsByDate[key].push(session);
  });

  const todaysSessions = sessionsByDate[format(new Date(), 'yyyy-MM-dd')] || [];
  const completedToday = todaysSessions.filter((s: any) => s.completed).length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Study Planner</h1>
          <p className="text-sm text-muted-foreground mt-0.5">AI-generated study schedules</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
        >
          <Sparkles className="h-4 w-4" /> New Plan
        </button>
      </div>

      {/* Plan selector */}
      {plans?.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {plans?.map((plan: any) => (
            <button
              key={plan.id}
              onClick={() => setActivePlanId(plan.id)}
              className={cn(
                'shrink-0 px-3.5 py-2 rounded-xl border text-sm font-medium transition-all',
                activePlan?.id === plan.id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border/50 hover:border-border text-muted-foreground hover:text-foreground'
              )}
            >
              {plan.title}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 rounded-2xl shimmer" />)}
        </div>
      ) : !activePlan ? (
        <EmptyPlanner onCreate={() => setShowCreate(true)} />
      ) : (
        <>
          {/* Today's summary */}
          {todaysSessions.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-gradient-to-r from-primary/10 to-purple-500/10 border border-primary/20">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">Today's Goal</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {completedToday} / {todaysSessions.length} sessions completed
                  </p>
                </div>
                <div className="h-12 w-12 rounded-full border-4 border-primary/20 bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">
                    {todaysSessions.length > 0 ? Math.round((completedToday / todaysSessions.length) * 100) : 0}%
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Week navigation */}
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {format(weekStart, 'MMM d')} – {format(addDays(weekStart, 6), 'MMM d, yyyy')}
            </h2>
            <div className="flex items-center gap-1">
              <button onClick={() => setWeekOffset(w => w - 1)} className="p-1.5 rounded-lg hover:bg-accent transition-colors">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button onClick={() => setWeekOffset(0)} className="px-2 py-1 rounded-lg text-xs hover:bg-accent transition-colors">Today</button>
              <button onClick={() => setWeekOffset(w => w + 1)} className="p-1.5 rounded-lg hover:bg-accent transition-colors">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Week grid */}
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day) => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const daySessions = sessionsByDate[dateKey] || [];
              const isToday = isSameDay(day, new Date());
              const allDone = daySessions.length > 0 && daySessions.every((s: any) => s.completed);
              return (
                <div key={dateKey} className={cn('min-h-[100px] rounded-xl border p-2 transition-colors',
                  isToday ? 'border-primary/30 bg-primary/5' : 'border-border/40 bg-card/30',
                  allDone && 'border-emerald-500/30 bg-emerald-500/5'
                )}>
                  <div className={cn('text-center mb-2',
                    isToday ? 'text-primary font-semibold' : 'text-muted-foreground'
                  )}>
                    <div className="text-[10px] uppercase">{format(day, 'EEE')}</div>
                    <div className={cn('text-sm font-bold mx-auto w-6 h-6 flex items-center justify-center rounded-full',
                      isToday && 'bg-primary text-primary-foreground'
                    )}>{format(day, 'd')}</div>
                  </div>
                  <div className="space-y-1">
                    {daySessions.map((session: any) => {
                      const subject = planDetails?.subjects?.find((s: any) => s.name === session.subject);
                      return (
                        <button
                          key={session.id}
                          onClick={() => !session.completed && completeMutation.mutate(session.id)}
                          className={cn('w-full text-left p-1.5 rounded-lg text-[10px] font-medium transition-all',
                            session.completed ? 'opacity-60 line-through' : 'hover:opacity-80 active:scale-95'
                          )}
                          style={{ backgroundColor: `${subject?.color || '#6366f1'}20`, color: subject?.color || '#6366f1' }}
                        >
                          <div className="flex items-center gap-1">
                            {session.completed && <CheckCircle className="h-2.5 w-2.5 shrink-0" />}
                            <span className="truncate">{session.subject}</span>
                          </div>
                          <div className="text-[9px] opacity-70">{session.duration}m</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subjects */}
          {planDetails?.subjects?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3">Subjects</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {planDetails.subjects.map((subject: any) => (
                  <div key={subject.id} className="p-4 rounded-xl border border-border/50 bg-card/50 flex items-center gap-3">
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: subject.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">{subject.name}</div>
                      <div className="text-xs text-muted-foreground">
                        Exam: {format(parseISO(subject.examDate), 'MMM d')} · {subject.chapters.length} chapters
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {showCreate && <CreatePlanModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}

function CreatePlanModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState('My Study Plan');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [subjects, setSubjects] = useState([{ name: '', chapters: '', examDate: '', color: SUBJECT_COLORS[0] }]);
  const [generating, setGenerating] = useState(false);

  const addSubject = () => setSubjects(s => [...s, { name: '', chapters: '', examDate: '', color: SUBJECT_COLORS[s.length % SUBJECT_COLORS.length] }]);
  const updateSubject = (i: number, field: string, value: string) => {
    setSubjects(s => s.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  };
  const removeSubject = (i: number) => setSubjects(s => s.filter((_, idx) => idx !== i));

  const handleGenerate = async () => {
    const validSubjects = subjects.filter(s => s.name && s.examDate);
    if (!validSubjects.length) return toast.error('Add at least one subject with an exam date');
    setGenerating(true);
    try {
      await plannerApi.generate({
        title,
        startDate,
        endDate,
        hoursPerDay,
        subjects: validSubjects.map(s => ({
          name: s.name,
          chapters: s.chapters.split(',').map(c => c.trim()).filter(Boolean),
          examDate: s.examDate,
          hoursPerDay: hoursPerDay / validSubjects.length,
          color: s.color,
        }))
      });
      qc.invalidateQueries({ queryKey: ['study-plans'] });
      toast.success('Study plan created!');
      onClose();
    } catch { toast.error('Failed to create plan'); }
    finally { setGenerating(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg bg-card rounded-2xl border border-border shadow-2xl p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-semibold">Create Study Plan</h3>
            <p className="text-xs text-muted-foreground">AI generates optimal schedule</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-accent transition-colors"><X className="h-4 w-4" /></button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Plan Name</label>
            <input value={title} onChange={e => setTitle(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary/50" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Start Date</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary/50" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">End Date</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary/50" />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Hours per day: {hoursPerDay}h</label>
            <input type="range" min={1} max={10} value={hoursPerDay} onChange={e => setHoursPerDay(Number(e.target.value))} className="w-full accent-primary" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-muted-foreground">Subjects</label>
              <button onClick={addSubject} className="text-xs text-primary hover:underline flex items-center gap-1">
                <Plus className="h-3 w-3" /> Add subject
              </button>
            </div>
            <div className="space-y-3">
              {subjects.map((subject, i) => (
                <div key={i} className="p-3 rounded-xl border border-border/50 bg-muted/30 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full shrink-0 cursor-pointer" style={{ backgroundColor: subject.color }} />
                    <input value={subject.name} onChange={e => updateSubject(i, 'name', e.target.value)}
                      placeholder="Subject name (e.g., Mathematics)"
                      className="flex-1 bg-transparent text-sm outline-none" />
                    {subjects.length > 1 && (
                      <button onClick={() => removeSubject(i)} className="p-1 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <input value={subject.chapters} onChange={e => updateSubject(i, 'chapters', e.target.value)}
                    placeholder="Chapters (comma-separated)"
                    className="w-full bg-muted/50 border border-border/50 rounded-lg px-3 py-2 text-xs outline-none" />
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
                    <input type="date" value={subject.examDate} onChange={e => updateSubject(i, 'examDate', e.target.value)}
                      className="flex-1 bg-muted/50 border border-border/50 rounded-lg px-3 py-2 text-xs outline-none" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm hover:bg-accent transition-colors">Cancel</button>
          <button onClick={handleGenerate} disabled={generating}
            className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="h-4 w-4" /> Generate Plan</>}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function EmptyPlanner({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-16 w-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4">
        <CalendarDays className="h-8 w-8 text-indigo-400" />
      </div>
      <h3 className="text-base font-semibold mb-1">No study plan yet</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">Create an AI-powered study plan tailored to your exam schedule</p>
      <button onClick={onCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90">
        <Sparkles className="h-4 w-4" /> Create AI Study Plan
      </button>
    </div>
  );
}
