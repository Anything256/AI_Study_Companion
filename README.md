# 🎓 AI Study Companion

A production-ready, globally scalable AI-powered study platform that helps students worldwide study smarter and more efficiently.

---

## 🚀 Features

| Feature | Description |
|---|---|
| 🤖 AI Study Assistant | ChatGPT-style chat with context from your notes |
| 📄 Document Upload | PDF, DOCX, PPT, Image extraction + embeddings |
| 📝 Smart Summarizer | Auto-generates summaries, bullet points, key concepts |
| 🃏 Flashcard Generator | AI creates spaced-repetition flashcards |
| 📊 Quiz Generator | MCQ, True/False, Short Answer with scoring |
| 📅 Study Planner | AI-generated exam-aware study schedules |
| 💡 Doubt Solver | Step-by-step AI explanations |
| 🔍 Semantic Search | Search across all your notes with vector search |

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                     CLIENTS                             │
│         Web (Next.js)  │  Mobile (PWA)                  │
└───────────────┬─────────────────────────────────────────┘
                │ HTTPS
┌───────────────▼─────────────────────────────────────────┐
│              CDN / Edge (Vercel)                         │
└───────────────┬─────────────────────────────────────────┘
                │
┌───────────────▼─────────────────────────────────────────┐
│              API Gateway (Express.js)                    │
│         Rate Limiting │ Auth │ Validation                │
└──┬────────────┬───────────────┬─────────────┬───────────┘
   │            │               │             │
┌──▼──┐   ┌────▼────┐   ┌──────▼──┐   ┌─────▼──────┐
│Auth │   │ AI Svc  │   │ Notes   │   │ Quiz/Flash │
│Svc  │   │(OpenAI) │   │ Service │   │ Service    │
└──┬──┘   └────┬────┘   └──────┬──┘   └─────┬──────┘
   │            │               │             │
┌──▼────────────▼───────────────▼─────────────▼──────────┐
│                    Data Layer                            │
│  PostgreSQL │ Redis Cache │ Pinecone (Vectors)          │
│  Supabase   │ Bull Queue  │ Cloudinary (Files)          │
└─────────────────────────────────────────────────────────┘
```

### Scalability Design
- **Horizontal scaling**: Stateless API servers behind load balancer
- **Redis caching**: Session data, AI responses, frequent queries
- **Vector DB**: Pinecone/pgvector for semantic search at scale
- **Bull queues**: Background jobs for file processing & embeddings
- **CDN**: Static assets on Vercel Edge Network
- **Connection pooling**: PgBouncer for PostgreSQL connections

---

## 📁 Project Structure

```
ai-study-companion/
├── frontend/                    # Next.js 14 App Router
│   ├── app/
│   │   ├── (auth)/             # Auth pages
│   │   ├── dashboard/          # Main dashboard
│   │   ├── chat/               # AI Chat
│   │   ├── notes/              # Notes library
│   │   ├── flashcards/         # Flashcard system
│   │   ├── quizzes/            # Quiz system
│   │   ├── planner/            # Study planner
│   │   └── profile/            # User profile
│   ├── components/
│   │   ├── ui/                 # ShadCN components
│   │   ├── layout/             # Sidebar, Header, etc.
│   │   ├── chat/               # Chat components
│   │   ├── notes/              # Notes components
│   │   ├── flashcards/         # Flashcard components
│   │   └── quizzes/            # Quiz components
│   ├── lib/                    # Utilities, API client
│   ├── hooks/                  # Custom React hooks
│   └── store/                  # Zustand state management
│
├── backend/                    # Express.js API
│   └── src/
│       ├── controllers/        # Request handlers
│       ├── services/           # Business logic
│       ├── models/             # Database models
│       ├── middleware/         # Auth, rate limit, etc.
│       ├── routes/             # API routes
│       ├── utils/              # Helpers
│       ├── jobs/               # Background workers
│       └── config/             # Configuration
│
└── docs/                       # Architecture & API docs
```

---

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** - App Router, SSR, ISR
- **Tailwind CSS** - Utility-first styling
- **ShadCN UI** - Accessible component library
- **Framer Motion** - Animations
- **React Query** - Server state management
- **Zustand** - Client state management

### Backend
- **Node.js + Express** - API server
- **PostgreSQL** - Primary database (Supabase)
- **Redis** - Caching & session store
- **Bull** - Job queues
- **Pinecone** - Vector database

### AI/ML
- **OpenAI GPT-4** - Chat, summarization, quizzes
- **OpenAI Embeddings** - Semantic search
- **LangChain** - RAG pipeline

### Infrastructure
- **Vercel** - Frontend deployment
- **Railway/Render** - Backend deployment
- **Supabase** - PostgreSQL + Auth
- **Cloudinary** - File storage
- **Upstash Redis** - Managed Redis

---

## ⚙️ Environment Variables

### Frontend (.env.local)
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_FIREBASE_API_KEY=your_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
```

### Backend (.env)
```env
PORT=4000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host:5432/studyai
DIRECT_URL=postgresql://user:pass@host:5432/studyai

# Redis
REDIS_URL=redis://localhost:6379
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_token

# Auth
CLERK_SECRET_KEY=sk_test_xxx
JWT_SECRET=your_very_long_jwt_secret_here

# AI
OPENAI_API_KEY=sk-xxx
PINECONE_API_KEY=your_key
PINECONE_ENVIRONMENT=us-east-1
PINECONE_INDEX=study-companion

# Storage
CLOUDINARY_CLOUD_NAME=your_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

# Free Tier Limits
FREE_TIER_CHAT_LIMIT=20
FREE_TIER_UPLOAD_LIMIT=5
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- pnpm or npm

### 1. Clone & Install

```bash
git clone https://github.com/yourorg/ai-study-companion
cd ai-study-companion

# Install frontend deps
cd frontend && npm install

# Install backend deps
cd ../backend && npm install
```

### 2. Database Setup

```bash
# Backend
cd backend
npx prisma generate
npx prisma db push
npx prisma db seed
```

### 3. Start Development

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev

# Terminal 3 - Redis (local)
redis-server

# Terminal 4 - Background Workers
cd backend && npm run workers
```

### 4. Open App
Visit `http://localhost:3000`

---

## 🌐 Deployment

### Frontend → Vercel
```bash
cd frontend
vercel --prod
```

### Backend → Railway
```bash
# Install Railway CLI
npm install -g @railway/cli

cd backend
railway login
railway init
railway up
```

### Database → Supabase
1. Create project at supabase.com
2. Copy `DATABASE_URL` from Settings → Database
3. Run `npx prisma db push`

---

## 💰 Monetization

| Feature | Free | Premium ($9.99/mo) |
|---|---|---|
| AI Chats/day | 20 | Unlimited |
| Uploads | 5 total | Unlimited |
| Flashcard sets | 3 | Unlimited |
| Quizzes | 5/month | Unlimited |
| Study Planner | Basic | AI-powered |
| Priority support | ❌ | ✅ |

---

## 🔒 Security

- JWT + Firebase/Clerk authentication
- Rate limiting per IP and per user
- File type validation and scanning
- SQL injection prevention (Prisma ORM)
- XSS protection headers
- CORS configuration
- Input sanitization
- Encrypted environment variables

---

## 📄 License

MIT License - See LICENSE file for details.
