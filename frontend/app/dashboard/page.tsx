'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { userApi, documentsApi, flashcardsApi, quizzesApi } from '@/lib/api/client';
import { formatDistanceToNow } from 'date-fns';

const S = {
  page: { minHeight: '100vh', background: '#0a0a0f', color: '#e8eaf0', fontFamily: "'Inter', -apple-system, sans-serif", padding: '32px 24px', maxWidth: '1280px', margin: '0 auto' } as React.CSSProperties,
  card: { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '20px', transition: 'all 0.2s', cursor: 'pointer' } as React.CSSProperties,
};

export default function DashboardPage() {
  const { data: stats } = useQuery({ queryKey: ['user-stats'], queryFn: userApi.getStats, retry: false });
  const { data: documents } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list, retry: false });
  const { data: flashcardSets } = useQuery({ queryKey: ['flashcard-sets'], queryFn: flashcardsApi.getSets, retry: false });
  const { data: quizzes } = useQuery({ queryKey: ['quizzes'], queryFn: quizzesApi.list, retry: false });

  const statCards = [
    { label: 'Documents', value: documents?.total ?? 0, icon: '📄', color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', href: '/notes' },
    { label: 'Flashcard Sets', value: flashcardSets?.length ?? 0, icon: '🃏', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', href: '/flashcards' },
    { label: 'Quizzes Taken', value: quizzes?.length ?? 0, icon: '🧠', color: '#10b981', bg: 'rgba(16,185,129,0.1)', href: '/quizzes' },
    { label: 'Study Streak', value: `${stats?.streak ?? 7}d`, icon: '🔥', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', href: '/planner' },
  ];

  const quickActions = [
    { label: 'Ask AI', desc: 'Chat with assistant', icon: '💬', href: '/chat', gradient: 'linear-gradient(135deg, #3b82f6, #6366f1)' },
    { label: 'Upload Notes', desc: 'Add study materials', icon: '📄', href: '/notes', gradient: 'linear-gradient(135deg, #8b5cf6, #ec4899)' },
    { label: 'Practice', desc: 'Review flashcards', icon: '🃏', href: '/flashcards', gradient: 'linear-gradient(135deg, #10b981, #06b6d4)' },
    { label: 'Take Quiz', desc: 'Test your knowledge', icon: '🧠', href: '/quizzes', gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
    { label: 'Planner', desc: "Today's schedule", icon: '📅', href: '/planner', gradient: 'linear-gradient(135deg, #ec4899, #f43f5e)' },
    { label: 'Doubt Solver', desc: 'Get explanations', icon: '💡', href: '/doubt', gradient: 'linear-gradient(135deg, #06b6d4, #3b82f6)' },
  ];

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '6px' }}>
            Good morning! 👋
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '15px' }}>
            You have <strong style={{ color: '#e8eaf0' }}>3 sessions</strong> planned today.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '12px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
          <span>🔥</span>
          <span style={{ fontSize: '14px', fontWeight: 600, color: '#fbbf24' }}>{stats?.streak ?? 7} day streak</span>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {statCards.map((stat) => (
          <Link key={stat.label} href={stat.href} style={{ textDecoration: 'none' }}>
            <div style={{ ...S.card }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 25px rgba(0,0,0,0.3)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none'; }}
            >
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: stat.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', marginBottom: '16px' }}>{stat.icon}</div>
              <div style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '-0.02em', color: '#fff' }}>{stat.value}</div>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginTop: '4px' }}>{stat.label}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '16px', letterSpacing: '-0.01em' }}>Quick Actions</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
          {quickActions.map((action) => (
            <Link key={action.label} href={action.href} style={{ textDecoration: 'none' }}>
              <div style={{ ...S.card, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '20px 12px', textAlign: 'center' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 25px rgba(0,0,0,0.3)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.15)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)'; }}
              >
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: action.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>{action.icon}</div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>{action.label}</div>
                  <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginTop: '2px' }}>{action.desc}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Recent Documents */}
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700 }}>Recent Documents</h2>
            <Link href="/notes" style={{ fontSize: '13px', color: '#818cf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>View all →</Link>
          </div>
          <div>
            {documents?.documents?.length > 0 ? documents.documents.slice(0, 5).map((doc: any) => (
              <Link key={doc.id} href={`/notes`} style={{ textDecoration: 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 20px', transition: 'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                >
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 }}>📄</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '14px', fontWeight: 500, color: '#e8eaf0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.title}</div>
                    <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)', marginTop: '2px' }}>
                      {doc.fileType} · {formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                  <div style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '6px', fontWeight: 500, background: doc.status === 'COMPLETED' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: doc.status === 'COMPLETED' ? '#34d399' : '#fbbf24', flexShrink: 0 }}>
                    {doc.status.toLowerCase()}
                  </div>
                </div>
              </Link>
            )) : (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: '32px', marginBottom: '8px' }}>📄</div>
                <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.3)' }}>No documents yet</p>
                <Link href="/notes" style={{ fontSize: '13px', color: '#818cf8', textDecoration: 'none', marginTop: '8px', display: 'block' }}>Upload your first notes →</Link>
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Weekly Progress */}
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 700 }}>Weekly Progress</h2>
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>This week</span>
            </div>
            {[
              { label: 'Documents studied', value: 75, color: '#6366f1' },
              { label: 'Flashcards reviewed', value: 60, color: '#8b5cf6' },
              { label: 'Quiz accuracy', value: 85, color: '#10b981' },
            ].map((item) => (
              <div key={item.label} style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}>{item.label}</span>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#e8eaf0' }}>{item.value}%</span>
                </div>
                <div style={{ height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '100px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${item.value}%`, background: item.color, borderRadius: '100px', transition: 'width 1s ease' }} />
                </div>
              </div>
            ))}
          </div>

          {/* AI Study Tip */}
          <div style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '16px', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>⚡</div>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#818cf8' }}>AI Study Tip</span>
            </div>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.55)', lineHeight: 1.7 }}>
              Based on your study pattern, you learn best in <strong style={{ color: '#e8eaf0' }}>45-minute focused sessions</strong>. Try the Pomodoro technique — 45 min study, 15 min break. You have 3 flashcard sets due for review today!
            </p>
            <Link href="/planner" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '12px', fontSize: '13px', color: '#818cf8', textDecoration: 'none', fontWeight: 500 }}>
              View study plan →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
