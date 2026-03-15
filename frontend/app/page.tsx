'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0f', color: '#e8eaf0', fontFamily: "'Inter', -apple-system, sans-serif", overflowX: 'hidden' }}>
      
      {/* Animated background */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', top: '30%', right: '-10%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', bottom: '10%', left: '20%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 70%)' }} />
      </div>

      {/* Navbar */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: scrolled ? 'rgba(10,10,15,0.9)' : 'transparent',
        backdropFilter: 'blur(20px)',
        transition: 'background 0.3s',
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 20px rgba(99,102,241,0.4)' }}>
              <span style={{ fontSize: '18px' }}>✦</span>
            </div>
            <div>
              <span style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em' }}>Study Companion</span>
              <span style={{ fontSize: '10px', background: 'rgba(99,102,241,0.2)', color: '#818cf8', padding: '2px 6px', borderRadius: '4px', marginLeft: '6px', fontWeight: 600 }}>AI</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '32px', fontSize: '14px', color: 'rgba(255,255,255,0.6)' }}>
            {['Features', 'Pricing', 'Reviews'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={e => (e.target as HTMLElement).style.color = '#fff'}
                onMouseLeave={e => (e.target as HTMLElement).style.color = 'rgba(255,255,255,0.6)'}
              >{item}</a>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <Link href="/auth/login">
              <button style={{ padding: '8px 18px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.8)', borderRadius: '10px', cursor: 'pointer', fontSize: '14px', transition: 'all 0.2s' }}
                onMouseEnter={e => { (e.target as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.3)'; }}
                onMouseLeave={e => { (e.target as HTMLElement).style.background = 'transparent'; (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.15)'; }}
              >Log in</button>
            </Link>
            <Link href="/auth/signup">
              <button style={{ padding: '8px 18px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none', color: '#fff', borderRadius: '10px', cursor: 'pointer', fontSize: '14px', fontWeight: 600, boxShadow: '0 4px 15px rgba(99,102,241,0.35)', transition: 'all 0.2s' }}
                onMouseEnter={e => (e.target as HTMLElement).style.transform = 'translateY(-1px)'}
                onMouseLeave={e => (e.target as HTMLElement).style.transform = 'translateY(0)'}
              >Get Started Free</button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ position: 'relative', zIndex: 1, padding: '100px 24px 80px', textAlign: 'center', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', borderRadius: '100px', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)', fontSize: '13px', color: '#818cf8', marginBottom: '32px', fontWeight: 500 }}>
          <span>⚡</span> Powered by GPT-4 · Used by 50,000+ students worldwide
        </div>

        <h1 style={{ fontSize: 'clamp(40px, 6vw, 72px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: '24px' }}>
          Study smarter with your{' '}
          <span style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7, #06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            AI companion
          </span>
        </h1>

        <p style={{ fontSize: '18px', color: 'rgba(255,255,255,0.55)', lineHeight: 1.7, marginBottom: '40px', maxWidth: '620px', margin: '0 auto 40px' }}>
          Upload your notes, get instant AI summaries, generate flashcards and quizzes automatically, and follow a personalized study plan — all in one beautiful app.
        </p>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/auth/signup">
            <button style={{ padding: '14px 28px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none', color: '#fff', borderRadius: '14px', cursor: 'pointer', fontSize: '16px', fontWeight: 600, boxShadow: '0 8px 30px rgba(99,102,241,0.4)', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
            >Start studying for free →</button>
          </Link>
          <Link href="/dashboard">
            <button style={{ padding: '14px 28px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.8)', borderRadius: '14px', cursor: 'pointer', fontSize: '16px', fontWeight: 500, transition: 'all 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
            >See demo</button>
          </Link>
        </div>

        <p style={{ marginTop: '16px', fontSize: '13px', color: 'rgba(255,255,255,0.35)' }}>
          Free forever · No credit card required · 20 AI chats/day
        </p>

        {/* App preview mockup */}
        <div style={{ marginTop: '64px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', overflow: 'hidden', boxShadow: '0 40px 80px rgba(0,0,0,0.5)' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ff5f57' }} />
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#febc2e' }} />
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#28c840' }} />
            <div style={{ flex: 1, textAlign: 'center' }}>
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.05)', padding: '3px 12px', borderRadius: '6px' }}>✦ AI Study Companion</span>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', minHeight: '280px' }}>
            <div style={{ borderRight: '1px solid rgba(255,255,255,0.06)', padding: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {['Dashboard', 'AI Chat', 'Notes', 'Flashcards', 'Quizzes', 'Planner'].map((item, i) => (
                <div key={item} style={{ padding: '8px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 500, background: i === 1 ? 'rgba(99,102,241,0.15)' : 'transparent', color: i === 1 ? '#818cf8' : 'rgba(255,255,255,0.45)', cursor: 'pointer' }}>
                  {item}
                </div>
              ))}
            </div>
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>✦</div>
                <span style={{ fontSize: '14px', fontWeight: 600 }}>AI Study Assistant</span>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', marginLeft: 'auto' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ background: 'rgba(99,102,241,0.2)', borderRadius: '12px 12px 4px 12px', padding: '10px 14px', fontSize: '13px', maxWidth: '70%', color: 'rgba(255,255,255,0.8)' }}>
                  Explain photosynthesis in simple terms
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', flexShrink: 0 }} />
                <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '4px 12px 12px 12px', padding: '10px 14px', fontSize: '13px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.5 }}>
                  Photosynthesis is how plants make their own food using sunlight, water and CO₂...
                  <span style={{ display: 'inline-block', width: '2px', height: '14px', background: '#6366f1', marginLeft: '2px', animation: 'blink 1s infinite', verticalAlign: 'text-bottom' }} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '8px' }}>
                {[['📄', '12', 'Notes'], ['🃏', '48', 'Cards'], ['✅', '6', 'Quizzes']].map(([emoji, num, label]) => (
                  <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '10px', padding: '10px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ fontSize: '18px', marginBottom: '4px' }}>{emoji}</div>
                    <div style={{ fontSize: '18px', fontWeight: 700 }}>{num}</div>
                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ position: 'relative', zIndex: 1, borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '48px 24px', background: 'rgba(255,255,255,0.02)' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '32px', textAlign: 'center' }}>
          {[['50K+', 'Active Students'], ['2M+', 'Notes Processed'], ['98%', 'Satisfaction Rate'], ['40+', 'Countries']].map(([val, label]) => (
            <div key={label}>
              <div style={{ fontSize: '36px', fontWeight: 800, background: 'linear-gradient(135deg, #6366f1, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{val}</div>
              <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.45)', marginTop: '4px' }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" style={{ position: 'relative', zIndex: 1, padding: '96px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '64px' }}>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '16px' }}>Everything you need to ace your exams</h2>
          <p style={{ fontSize: '18px', color: 'rgba(255,255,255,0.45)', maxWidth: '500px', margin: '0 auto' }}>Six powerful AI tools that work together to make you a more effective learner.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          {[
            { icon: '💬', title: 'AI Study Chat', desc: 'ChatGPT-style assistant with full context from your uploaded notes. Ask anything, get expert answers instantly.', gradient: 'linear-gradient(135deg, #3b82f6, #6366f1)', badge: 'Most Popular' },
            { icon: '📄', title: 'Smart Summarizer', desc: 'Upload PDF, DOCX, or images. AI extracts key points, creates bullet summaries and exam revision sheets.', gradient: 'linear-gradient(135deg, #8b5cf6, #ec4899)', badge: null },
            { icon: '🃏', title: 'Flashcard Generator', desc: 'Auto-creates spaced-repetition flashcards from your notes. SM-2 algorithm maximizes memory retention.', gradient: 'linear-gradient(135deg, #10b981, #06b6d4)', badge: null },
            { icon: '🧠', title: 'Quiz Generator', desc: 'AI generates MCQ, True/False, and short-answer quizzes with difficulty levels and instant scoring.', gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)', badge: null },
            { icon: '📅', title: 'Study Planner', desc: 'Enter your exam dates and subjects. AI creates a smart day-by-day study plan optimized for retention.', gradient: 'linear-gradient(135deg, #ec4899, #f43f5e)', badge: 'New' },
            { icon: '🔍', title: 'Semantic Search', desc: 'Search across all your notes using natural language. AI understands meaning, not just keywords.', gradient: 'linear-gradient(135deg, #06b6d4, #3b82f6)', badge: null },
          ].map((feature) => (
            <div key={feature.title} style={{ padding: '28px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)', position: 'relative', transition: 'all 0.3s', cursor: 'default' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.02)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
            >
              {feature.badge && (
                <div style={{ position: 'absolute', top: '16px', right: '16px', fontSize: '11px', background: 'rgba(99,102,241,0.15)', color: '#818cf8', padding: '3px 8px', borderRadius: '100px', fontWeight: 600 }}>{feature.badge}</div>
              )}
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: feature.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', marginBottom: '16px', boxShadow: '0 8px 20px rgba(0,0,0,0.3)' }}>{feature.icon}</div>
              <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '10px', letterSpacing: '-0.01em' }}>{feature.title}</h3>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.7 }}>{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section id="reviews" style={{ position: 'relative', zIndex: 1, padding: '96px 24px', background: 'rgba(255,255,255,0.01)' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, textAlign: 'center', marginBottom: '48px', letterSpacing: '-0.03em' }}>Loved by students worldwide</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
            {[
              { name: 'Priya S.', role: 'Medical Student', text: 'This app completely changed how I study. The AI summaries save me hours, and the spaced repetition flashcards are incredible for memorizing medical terms.' },
              { name: 'Marcus T.', role: 'Computer Science', text: 'The quiz generator is a game changer. It creates perfect practice questions from my lecture notes automatically. My exam scores improved by 30%.' },
              { name: 'Aisha M.', role: 'Law Student', text: 'The study planner knows my exam dates and tells me exactly what to study each day. My grades went up significantly after just one semester.' },
            ].map((t) => (
              <div key={t.name} style={{ padding: '28px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)' }}>
                <div style={{ display: 'flex', gap: '3px', marginBottom: '16px' }}>
                  {[1,2,3,4,5].map(i => <span key={i} style={{ color: '#f59e0b', fontSize: '16px' }}>★</span>)}
                </div>
                <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)', lineHeight: 1.7, marginBottom: '20px' }}>"{t.text}"</p>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '14px' }}>{t.name}</div>
                  <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" style={{ position: 'relative', zIndex: 1, padding: '96px 24px', maxWidth: '800px', margin: '0 auto' }}>
        <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, textAlign: 'center', marginBottom: '12px', letterSpacing: '-0.03em' }}>Simple, transparent pricing</h2>
        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', marginBottom: '48px' }}>Start free, upgrade when you need more</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          {[
            { name: 'Free', price: '$0', period: 'forever', features: ['20 AI chats per day', '5 document uploads', '3 flashcard sets', '5 quizzes/month', 'Basic study planner'], isPro: false },
            { name: 'Premium', price: '$9.99', period: '/month', features: ['Unlimited AI chats', 'Unlimited uploads', 'Unlimited flashcards', 'Unlimited quizzes', 'AI-powered planner', 'Priority support'], isPro: true },
          ].map((plan) => (
            <div key={plan.name} style={{ padding: '32px', borderRadius: '20px', border: `1px solid ${plan.isPro ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.07)'}`, background: plan.isPro ? 'rgba(99,102,241,0.05)' : 'rgba(255,255,255,0.02)' }}>
              <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>{plan.name}</div>
              <div style={{ marginBottom: '24px' }}>
                <span style={{ fontSize: '40px', fontWeight: 800 }}>{plan.price}</span>
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)' }}>{plan.period}</span>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, marginBottom: '28px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {plan.features.map(f => (
                  <li key={f} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: 'rgba(255,255,255,0.7)' }}>
                    <span style={{ color: plan.isPro ? '#818cf8' : '#10b981', fontSize: '16px' }}>✓</span> {f}
                  </li>
                ))}
              </ul>
              <Link href="/auth/signup">
                <button style={{ width: '100%', padding: '12px', borderRadius: '12px', background: plan.isPro ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.06)', border: plan.isPro ? 'none' : '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '15px', fontWeight: 600, cursor: 'pointer', boxShadow: plan.isPro ? '0 4px 20px rgba(99,102,241,0.3)' : 'none', transition: 'all 0.2s' }}
                  onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-1px)')}
                  onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
                >
                  {plan.isPro ? 'Upgrade to Premium' : 'Get started free'}
                </button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ position: 'relative', zIndex: 1, padding: '96px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', margin: '0 auto 24px', boxShadow: '0 8px 30px rgba(99,102,241,0.4)' }}>✦</div>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, marginBottom: '16px', letterSpacing: '-0.03em' }}>Ready to study smarter?</h2>
          <p style={{ color: 'rgba(255,255,255,0.45)', marginBottom: '32px', fontSize: '18px' }}>Join 50,000+ students already using AI Study Companion</p>
          <Link href="/auth/signup">
            <button style={{ padding: '16px 36px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none', color: '#fff', borderRadius: '14px', cursor: 'pointer', fontSize: '17px', fontWeight: 700, boxShadow: '0 8px 30px rgba(99,102,241,0.4)', transition: 'all 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
            >Get started for free →</button>
          </Link>
          <p style={{ marginTop: '12px', fontSize: '13px', color: 'rgba(255,255,255,0.3)' }}>No credit card required</p>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ position: 'relative', zIndex: 1, borderTop: '1px solid rgba(255,255,255,0.06)', padding: '32px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>✦</div>
            <span style={{ fontWeight: 700, fontSize: '14px' }}>AI Study Companion</span>
          </div>
          <div style={{ display: 'flex', gap: '24px', fontSize: '13px', color: 'rgba(255,255,255,0.35)' }}>
            <span>🔒 Secure & Private</span>
            <span>🌍 Available Worldwide</span>
            <span>👥 50K+ Students</span>
          </div>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.25)' }}>© 2026 AI Study Companion. All rights reserved.</p>
        </div>
      </footer>

      <style>{`
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        a { text-decoration: none; }
        @media (max-width: 768px) {
          nav > div > div:nth-child(2) { display: none; }
        }
      `}</style>
    </div>
  );
}
