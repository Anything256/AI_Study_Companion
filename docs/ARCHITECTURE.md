# AI Study Companion — Architecture Documentation

## 🏗️ System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          GLOBAL USERS                                │
│              (Mobile / Desktop / PWA browsers)                       │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTPS
                    ┌───────────▼────────────┐
                    │   Vercel Edge Network   │
                    │   (CDN + SSR + ISR)     │
                    │   Next.js 14 App Router │
                    └───────────┬────────────┘
                                │ API calls
                    ┌───────────▼────────────┐
                    │    Load Balancer        │
                    │  (Railway/Render LB)    │
                    └──────┬────────┬─────────┘
                           │        │
              ┌────────────▼──┐  ┌──▼─────────────┐
              │ API Server 1  │  │  API Server 2   │
              │ Express.js    │  │  Express.js     │
              │ Node.js 20    │  │  Node.js 20     │
              └────────┬──────┘  └──────┬──────────┘
                       │                │
         ┌─────────────▼────────────────▼────────────┐
         │              Shared Data Layer              │
         │                                            │
         │  ┌──────────┐  ┌──────────┐  ┌──────────┐│
         │  │PostgreSQL│  │  Redis   │  │Pinecone  ││
         │  │(Supabase)│  │(Upstash) │  │(Vectors) ││
         │  └──────────┘  └──────────┘  └──────────┘│
         │                                            │
         │  ┌──────────┐  ┌──────────┐  ┌──────────┐│
         │  │ Bull     │  │Cloudinary│  │ OpenAI   ││
         │  │ Queues   │  │(Storage) │  │  API     ││
         │  └──────────┘  └──────────┘  └──────────┘│
         └────────────────────────────────────────────┘
```

### Request Flow

1. **User Request** → Vercel Edge (CDN cache check)
2. **Cache Miss** → Next.js SSR/ISR page generation
3. **API Call** → Load Balancer → API Server
4. **Auth Check** → Firebase token verify → Redis cache
5. **Business Logic** → Service layer
6. **AI Call** → OpenAI API (cached in Redis)
7. **Data** → PostgreSQL (via Prisma + PgBouncer)
8. **Vector Search** → Pinecone
9. **File Storage** → Cloudinary CDN

---

## 📊 Data Flow for Document Processing

```
User uploads file
        │
        ▼
Multer (multipart)
        │
        ▼
Text Extraction (pdf-parse / mammoth / tesseract)
        │
        ▼
Upload to Cloudinary → Store URL in PostgreSQL
        │
        ▼
Add to Bull Queue (async)
        │
        ▼
Background Worker picks up job
        │
        ├── Clean & chunk text (1000 tokens, 200 overlap)
        ├── Create embeddings (OpenAI text-embedding-3-small)
        ├── Store in Pinecone (with userId + documentId metadata)
        └── Update document status → COMPLETED
```

---

## 🤖 RAG (Retrieval-Augmented Generation) Pipeline

```
User sends chat message
        │
        ▼
Create query embedding
        │
        ▼
Semantic search in Pinecone
  (filter by userId + documentIds)
        │
        ▼
Retrieve top-K relevant chunks
        │
        ▼
Inject into system prompt as context
        │
        ▼
Stream GPT-4 response to client
        │
        ▼
Save to PostgreSQL (ChatMessage)
```

---

## ⚡ Caching Strategy

| Data Type | Cache | TTL |
|---|---|---|
| Auth tokens | Redis | 5 min |
| AI embeddings | Redis | 24 hours |
| Document summaries | Redis | 7 days |
| User session | Redis | 1 hour |
| Search results | Redis | 30 min |

---

## 🔒 Security Architecture

### Authentication Flow
```
Client → Firebase Sign In → ID Token
     → Send token in Authorization header
     → Backend verifies with Firebase Admin SDK
     → Cache verified user in Redis
     → Attach user to request
```

### Rate Limiting (per endpoint)
- General API: 100 req / 15 min
- Auth endpoints: 10 req / 15 min  
- AI endpoints: 20 req / 1 min
- File uploads: 10 req / 1 hour

### Free Tier Enforcement
- Tracked per user in PostgreSQL
- Reset daily at midnight UTC
- Redis for fast lookups

---

## 📈 Scalability Design

### Horizontal Scaling
- **Stateless API servers**: No in-memory session state
- **Shared Redis**: All servers access same cache
- **PgBouncer**: Connection pooling prevents DB overload
- **Bull Queue**: Distributed background jobs

### Database Optimization
```sql
-- Key indexes for performance
CREATE INDEX idx_documents_userid ON documents(user_id);
CREATE INDEX idx_embeddings_documentid ON embeddings(document_id);
CREATE INDEX idx_chat_sessions_userid ON chat_sessions(user_id);
CREATE INDEX idx_flashcards_next_review ON flashcards(next_review_at);

-- For vector search (pgvector alternative to Pinecone)
CREATE EXTENSION IF NOT EXISTS vector;
CREATE INDEX idx_embeddings_vector ON embeddings USING ivfflat(embedding vector_cosine_ops);
```

### AI Cost Optimization
- Cache embeddings (avoid re-computing)
- Cache AI summaries (7-day TTL)
- Use GPT-3.5 for simple tasks, GPT-4 for complex
- Limit context window size
- Batch embedding requests

---

## 🌐 Deployment Architecture

### Frontend (Vercel)
- Global Edge Network (100+ locations)
- Automatic ISR for public pages
- Serverless functions for API routes
- Automatic preview deployments

### Backend (Railway)
- Auto-scaling based on CPU/memory
- Zero-downtime deployments
- Built-in health checks
- Environment variable management

### Database (Supabase)
- Managed PostgreSQL 15
- Built-in connection pooler (PgBouncer)
- Real-time subscriptions available
- Automatic backups

### Redis (Upstash)
- Serverless Redis
- Global replicas
- REST API for edge functions
- Pay per request

---

## 🔄 Background Jobs Architecture

```
Bull Queue (Redis-backed)
├── document-processing
│   ├── Process uploaded document
│   ├── Create embeddings
│   ├── Store in Pinecone
│   └── Update document status
│
├── email-notifications
│   ├── Study reminder emails
│   └── Streak notifications
│
└── analytics
    ├── Usage tracking
    └── Study insights generation
```

Workers run as separate processes and can be scaled independently.

---

## 📱 Progressive Web App (PWA)

- Service worker for offline support
- Background sync for pending actions
- Push notifications for study reminders
- Install prompt for mobile users
- Cached assets for fast loading

---

## 🔑 Environment Variables Reference

### Critical (Required)
- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` - OpenAI API key
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - Minimum 32 character random string
- `FIREBASE_*` - Firebase Admin SDK credentials

### Optional (Enhanced Features)
- `PINECONE_*` - Vector database (can use pgvector instead)
- `CLOUDINARY_*` - File storage (can use local storage in dev)
- `STRIPE_*` - Payment processing for premium tier
