'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatApi, documentsApi } from '@/lib/api/client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import toast from 'react-hot-toast';

const MODES = [
  { id: 'SIMPLE', label: 'Simple', color: '#10b981' },
  { id: 'DETAILED', label: 'Detailed', color: '#6366f1' },
  { id: 'EXAM_FOCUSED', label: 'Exam', color: '#f59e0b' },
];

interface Message {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
}

export default function ChatPage() {
  const qc = useQueryClient();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState('');
  const [mode, setMode] = useState('DETAILED');
  const [showSidebar, setShowSidebar] = useState(false);
  const [showDocPicker, setShowDocPicker] = useState(false);
  const [attachedDocs, setAttachedDocs] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const streamRef = useRef('');

  const { data: sessions } = useQuery({ queryKey: ['chat-sessions'], queryFn: chatApi.getSessions });
  const { data: documents } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list });
  const { data: sessionMsgs } = useQuery({
    queryKey: ['chat-messages', sessionId],
    queryFn: () => chatApi.getMessages(sessionId!),
    enabled: !!sessionId,
  });

  useEffect(() => { if (sessionMsgs) setMessages(sessionMsgs); }, [sessionMsgs]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, streamContent]);
  useEffect(() => { streamRef.current = streamContent; }, [streamContent]);

  const createSession = useMutation({
    mutationFn: () => chatApi.createSession({ documentIds: attachedDocs }),
    onSuccess: (s) => { setSessionId(s.id); setMessages([]); qc.invalidateQueries({ queryKey: ['chat-sessions'] }); },
  });

  const deleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      await chatApi.deleteSession(id);
      if (sessionId === id) { setSessionId(null); setMessages([]); }
      qc.invalidateQueries({ queryKey: ['chat-sessions'] });
    } catch { toast.error('Failed to delete'); }
    finally { setDeletingId(null); }
  };

  const handleSend = useCallback(async () => {
    if (!input.trim() || streaming) return;
    let sid = sessionId;
    if (!sid) {
      try { const s = await createSession.mutateAsync(); sid = s.id; }
      catch { toast.error('Please log in first'); return; }
    }
    const msg: Message = { id: Date.now().toString(), role: 'USER', content: input.trim(), createdAt: new Date().toISOString() };
    setMessages(p => [...p, msg]);
    const text = input.trim();
    setInput('');
    if (inputRef.current) { inputRef.current.style.height = '44px'; }
    setStreaming(true);
    setStreamContent('');
    streamRef.current = '';
    try {
      await chatApi.sendMessageStream(sid!, text, mode,
        (chunk) => { streamRef.current += chunk; setStreamContent(p => p + chunk); },
        () => {
          setMessages(p => [...p, { id: (Date.now()+1).toString(), role: 'ASSISTANT', content: streamRef.current, createdAt: new Date().toISOString() }]);
          setStreaming(false); setStreamContent(''); streamRef.current = '';
          qc.invalidateQueries({ queryKey: ['chat-sessions'] });
        }
      );
    } catch { setStreaming(false); setStreamContent(''); toast.error('Failed to send message'); }
  }, [input, streaming, sessionId, mode]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', background: '#0a0a0f', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', color: '#ececec', overflow: 'hidden' }}>

      {/* Sidebar overlay on mobile */}
      {showSidebar && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 40 }} onClick={() => setShowSidebar(false)} />
      )}

      {/* Sidebar */}
      <div style={{
        position: window.innerWidth < 768 ? 'fixed' : 'relative',
        left: showSidebar || window.innerWidth >= 768 ? 0 : '-280px',
        top: 0, bottom: 0, width: '260px', zIndex: 50,
        background: '#111117', borderRight: '1px solid rgba(255,255,255,0.07)',
        display: 'flex', flexDirection: 'column',
        transition: 'left 0.25s ease',
      }}>
        <div style={{ padding: '12px' }}>
          <button onClick={() => { setSessionId(null); setMessages([]); setAttachedDocs([]); setShowSidebar(false); }}
            style={{ width: '100%', padding: '11px', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            ＋ New Chat
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 8px' }}>
          {!sessions?.length && <p style={{ textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.25)', padding: '20px 10px' }}>No chats yet</p>}
          {sessions?.map((s: any) => (
            <div key={s.id} onClick={() => { setSessionId(s.id); setShowSidebar(false); }}
              style={{ display: 'flex', alignItems: 'center', padding: '9px 10px', borderRadius: '9px', cursor: 'pointer', marginBottom: '2px', background: sessionId === s.id ? 'rgba(99,102,241,0.15)' : 'transparent', border: `1px solid ${sessionId === s.id ? 'rgba(99,102,241,0.25)' : 'transparent'}`, transition: 'all 0.15s' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 500, color: sessionId === s.id ? '#a5b4fc' : 'rgba(255,255,255,0.65)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title || 'New Chat'}</div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.25)', marginTop: '1px' }}>{s._count?.messages ?? 0} msgs</div>
              </div>
              <button onClick={(e) => deleteSession(s.id, e)}
                style={{ width: '26px', height: '26px', borderRadius: '6px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', cursor: 'pointer', fontSize: '12px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {deletingId === s.id ? '…' : '🗑'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100%' }}>

        {/* Header */}
        <div style={{ height: '52px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', padding: '0 12px', gap: '10px', background: '#0d0d14', flexShrink: 0 }}>
          {/* Menu button */}
          <button onClick={() => setShowSidebar(!showSidebar)}
            style={{ width: '34px', height: '34px', background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: '#ececec', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            ☰
          </button>

          <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', flexShrink: 0 }}>✦</div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>AI Study Assistant</div>
            <div style={{ fontSize: '11px', color: '#10b981' }}>● online</div>
          </div>

          {/* Mode selector */}
          <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
            {MODES.map(m => (
              <button key={m.id} onClick={() => setMode(m.id)}
                style={{ padding: '5px 8px', borderRadius: '7px', border: `1px solid ${mode === m.id ? m.color : 'rgba(255,255,255,0.1)'}`, background: mode === m.id ? `${m.color}18` : 'transparent', color: mode === m.id ? m.color : 'rgba(255,255,255,0.4)', fontSize: '11px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0' }}>
          {messages.length === 0 && !streaming ? (
            <WelcomeScreen onPrompt={p => { setInput(p); inputRef.current?.focus(); }} onAttach={() => setShowDocPicker(true)} />
          ) : (
            <div style={{ maxWidth: '720px', margin: '0 auto', padding: '0 12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {messages.map(msg => <ChatBubble key={msg.id} message={msg} />)}

              {streaming && (
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', flexShrink: 0, marginTop: '2px' }}>✦</div>
                  <div style={{ flex: 1, padding: '10px 14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '4px 14px 14px 14px', fontSize: '14px', lineHeight: 1.7 }}>
                    {streamContent ? (
                      <div className="ai-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{streamContent}</ReactMarkdown></div>
                    ) : (
                      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                        {[0,1,2].map(i => <div key={i} style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#6366f1', animation: `bob 0.6s ${i*0.15}s infinite alternate` }} />)}
                        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginLeft: '6px' }}>Thinking...</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div style={{ padding: '8px 12px 12px', background: '#0d0d14', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
          {/* Attached docs */}
          {attachedDocs.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
              {attachedDocs.map(id => {
                const doc = documents?.documents?.find((d: any) => d.id === id);
                return doc ? (
                  <div key={id} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '3px 8px', borderRadius: '6px', background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', fontSize: '11px', color: '#a5b4fc' }}>
                    📎 {doc.title.slice(0, 18)}{doc.title.length > 18 ? '…' : ''}
                    <button onClick={() => setAttachedDocs(d => d.filter(x => x !== id))} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '14px', padding: 0, lineHeight: 1 }}>×</button>
                  </div>
                ) : null;
              })}
            </div>
          )}

          {/* Input box */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '8px 10px' }}>
            <button onClick={() => setShowDocPicker(true)}
              style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.35)', cursor: 'pointer', fontSize: '18px', padding: '2px', flexShrink: 0, lineHeight: 1 }}>
              📎
            </button>

            <textarea ref={inputRef} value={input}
              onChange={e => {
                setInput(e.target.value);
                e.target.style.height = '44px';
                e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
              }}
              onKeyDown={handleKey}
              placeholder="Message AI Study Assistant..."
              rows={1}
              style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#ececec', fontSize: '14px', resize: 'none', lineHeight: 1.5, maxHeight: '100px', fontFamily: 'inherit', padding: '4px 0', height: '44px' }}
            />

            {streaming ? (
              <button onClick={() => { setStreaming(false); setStreamContent(''); streamRef.current = ''; }}
                style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', cursor: 'pointer', fontSize: '14px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                ⏹
              </button>
            ) : (
              <button onClick={handleSend} disabled={!input.trim()}
                style={{ width: '34px', height: '34px', borderRadius: '9px', background: input.trim() ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(255,255,255,0.06)', border: 'none', color: input.trim() ? '#fff' : 'rgba(255,255,255,0.25)', cursor: input.trim() ? 'pointer' : 'not-allowed', fontSize: '16px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: input.trim() ? '0 2px 10px rgba(99,102,241,0.4)' : 'none' }}>
                ➤
              </button>
            )}
          </div>

          <p style={{ textAlign: 'center', fontSize: '11px', color: 'rgba(255,255,255,0.18)', marginTop: '6px' }}>
            {streaming ? 'Generating... tap ⏹ to stop' : 'Enter to send · Shift+Enter for new line'}
          </p>
        </div>
      </div>

      {/* Doc picker modal */}
      {showDocPicker && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', zIndex: 60, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0' }}
          onClick={() => setShowDocPicker(false)}>
          <div style={{ background: '#111117', borderRadius: '20px 20px 0 0', width: '100%', maxWidth: '600px', maxHeight: '70vh', display: 'flex', flexDirection: 'column', border: '1px solid rgba(255,255,255,0.1)' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, fontSize: '15px' }}>📎 Attach Documents</span>
              <button onClick={() => setShowDocPicker(false)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: '22px' }}>×</button>
            </div>
            <div style={{ overflowY: 'auto', padding: '10px', flex: 1 }}>
              {!documents?.documents?.length ? (
                <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.35)', fontSize: '14px', padding: '24px' }}>No documents yet. Upload notes first!</p>
              ) : documents.documents.map((doc: any) => (
                <div key={doc.id}
                  onClick={() => setAttachedDocs(p => p.includes(doc.id) ? p.filter(x => x !== doc.id) : [...p, doc.id])}
                  style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '10px', cursor: 'pointer', border: `1px solid ${attachedDocs.includes(doc.id) ? 'rgba(99,102,241,0.35)' : 'transparent'}`, background: attachedDocs.includes(doc.id) ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.02)', marginBottom: '4px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(99,102,241,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 }}>📄</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.title}</div>
                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginTop: '2px' }}>{doc.fileType} · {doc.status}</div>
                  </div>
                  {attachedDocs.includes(doc.id) && <span style={{ color: '#818cf8', fontSize: '18px' }}>✓</span>}
                </div>
              ))}
            </div>
            <div style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button onClick={() => setShowDocPicker(false)}
                style={{ width: '100%', padding: '13px', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', border: 'none', borderRadius: '12px', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '15px' }}>
                Done · {attachedDocs.length} selected
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bob { from { transform: translateY(0); } to { transform: translateY(-5px); } }
        .ai-prose { font-size: 14px; line-height: 1.75; }
        .ai-prose p { margin-bottom: 10px; }
        .ai-prose p:last-child { margin-bottom: 0; }
        .ai-prose ul { list-style: disc; padding-left: 18px; margin-bottom: 10px; }
        .ai-prose ol { list-style: decimal; padding-left: 18px; margin-bottom: 10px; }
        .ai-prose li { margin-bottom: 5px; }
        .ai-prose h1 { font-size: 17px; font-weight: 600; margin: 14px 0 8px; }
        .ai-prose h2 { font-size: 15px; font-weight: 600; margin: 12px 0 6px; }
        .ai-prose h3 { font-size: 14px; font-weight: 600; margin: 10px 0 5px; }
        .ai-prose code { background: rgba(255,255,255,0.08); padding: 2px 5px; border-radius: 4px; font-size: 12px; font-family: monospace; }
        .ai-prose pre { background: rgba(0,0,0,0.35); padding: 12px; border-radius: 8px; overflow-x: auto; margin: 10px 0; }
        .ai-prose pre code { background: transparent; padding: 0; }
        .ai-prose strong { font-weight: 600; color: #fff; }
        .ai-prose blockquote { border-left: 3px solid #6366f1; padding-left: 10px; margin: 8px 0; color: rgba(255,255,255,0.6); font-style: italic; }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 4px; }
      `}</style>
    </div>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === 'USER';
  return (
    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flexDirection: isUser ? 'row-reverse' : 'row' }}>
      <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: isUser ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isUser ? '13px' : '13px', flexShrink: 0, marginTop: '2px' }}>
        {isUser ? '👤' : '✦'}
      </div>
      <div style={{
        maxWidth: 'calc(100% - 50px)',
        padding: '10px 14px',
        borderRadius: isUser ? '14px 14px 4px 14px' : '4px 14px 14px 14px',
        background: isUser ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(255,255,255,0.05)',
        border: isUser ? 'none' : '1px solid rgba(255,255,255,0.08)',
        fontSize: '14px',
        lineHeight: 1.7,
        boxShadow: isUser ? '0 2px 12px rgba(99,102,241,0.3)' : 'none',
        wordBreak: 'break-word',
      }}>
        {isUser ? (
          <span>{message.content}</span>
        ) : (
          <div className="ai-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}

function WelcomeScreen({ onPrompt, onAttach }: { onPrompt: (p: string) => void; onAttach: () => void }) {
  const suggestions = [
    'Explain in simple terms',
    'Summarize my notes',
    'Key points to remember',
    'Create practice questions',
    'Help me understand this',
    'What will appear on exam?',
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: '24px 16px', textAlign: 'center' }}>
      <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginBottom: '16px', boxShadow: '0 6px 20px rgba(99,102,241,0.4)' }}>✦</div>
      <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px', letterSpacing: '-0.01em' }}>How can I help you study?</h2>
      <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', marginBottom: '20px', maxWidth: '300px', lineHeight: 1.6 }}>Ask anything or attach your notes for smarter answers.</p>

      <button onClick={onAttach}
        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.12)', borderRadius: '10px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: '13px', marginBottom: '18px' }}>
        📎 Attach study materials
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px', width: '100%', maxWidth: '400px' }}>
        {suggestions.map(s => (
          <button key={s} onClick={() => onPrompt(s)}
            style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', color: 'rgba(255,255,255,0.55)', fontSize: '12px', cursor: 'pointer', textAlign: 'left', lineHeight: 1.4 }}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
