# 🤖 DocuBot — Self-Serve AI Docs & Community Support Agent (RAG)

> **Empower your Discord community with instant, grounded documentation answers and seamless one-click human escalation.**

---

## ⚡ Overview

**DocuBot** solves one of the largest operational headaches for community managers, open-source maintainers, indie game studios, and SaaS teams: **support fatigue from answering repetitive questions**.

Instead of relying on generic AI that hallucinates or archaic FAQ bots with rigid string matching, **DocuBot uses Retrieval-Augmented Generation (RAG)**:
1. **Indexes your real documentation** (Markdown, web pages, or manual entries) into local vector embeddings.
2. **Retrieves exact matching sections** using semantic similarity when a user asks a question in `/ask` or mentions the bot in support channels.
3. **Synthesizes a conversational, sourced response** with direct section references and code blocks.
4. **Provides a 1-Click "Escalate to Staff" Action**: If the AI doesn't resolve the issue, a single button click spawns a dedicated Discord Thread, tags `@Support Staff`, and carries over the full conversation history.

---

## 🛠️ Architecture

```
                    Discord Community Member
                               │
            ┌──────────────────┴──────────────────┐
            │                                     │
      /ask "How do I fix X?"             @DocuBot in #support
            │                                     │
            └──────────────────┬──────────────────┘
                               ▼
                       [DocuBot Gateway]
                               │
                               ▼
                    [Semantic Search Engine]
              (Cosine similarity over SQLite Vectors)
                               │
                     Top Retrieved Chunks
                               │
                               ▼
                 [Grounded Synthesis Engine]
                 (Strict Docs-Only Reasoning)
                               │
                               ▼
                    [Rich Interactive Embed]
                  ┌─────────────────────────┐
                  │ • Sourced Answer        │
                  │ • 📚 Exact Citations    │
                  │ • [👍] [👎] Feedback    │
                  │ • [🚨 Escalate to Staff]│
                  └────────────┬────────────┘
                               │ (Clicked Escalate)
                               ▼
                   [Support Escalation Hub]
              - Spawns Private Support Thread
              - Pings Configured Staff Role
              - Attaches User Query & Bot Context
```

---

## 🚀 Key Features

* **Grounded RAG Pipeline**: Uses Google Gemini (`text-embedding-004` + `gemini-1.5-flash`) with strict anti-hallucination prompts.
* **Embedded Vector Storage**: Powered by local SQLite with cosine similarity calculations. **Zero external vector databases or Docker containers required**.
* **Interactive Discord UI**: Rich Embeds, dynamic buttons (`👍 Helpful`, `👎 Not Helpful`, `🚨 Escalate to Staff`).
* **Automated Support Escalation**: Turns unanswered questions into Discord Threads with staff notifications.
* **Deflection & ROI Analytics**: `/docubot-stats` tracks total queries deflected, escalation rate, helpfulness ratio, and estimated hours saved.
* **On-the-fly Ingestion**: Admins can run `/index-doc` to embed new guides or announcements directly within Discord.
* **Offline Testing Suite**: Includes `npm run seed` and `npm run test:rag` to verify semantic search offline without connecting to Discord.

---

## 📋 Slash Commands

| Command | Permission | Description |
| :--- | :--- | :--- |
| `/ask <question>` | `@everyone` | Ask any question about the documentation with instant citations |
| `/index-doc <title> <content>` | `Manage Guild` | Ingest and embed a new documentation entry |
| `/list-docs` | `@everyone` | View all indexed document collections and chunk counts |
| `/docubot-stats` | `@everyone` | View support deflection metrics and hours saved |
| `/ping` | `@everyone` | Check bot latency and gateway status |

---

## ⚙️ Quickstart & Setup

### 1. Prerequisites
- **Node.js 18+** or **Node.js 22+**
- A Discord Application & Bot Token ([Discord Developer Portal](https://discord.com/developers/applications))
- A Google Gemini API Key ([Google AI Studio](https://aistudio.google.com/)) *(Free)*

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/FidaaYl/docubot.git
cd docubot

# Install dependencies
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your credentials:
```env
DISCORD_TOKEN=your_discord_bot_token
DISCORD_CLIENT_ID=your_discord_application_client_id
DISCORD_GUILD_ID=your_test_server_id # Optional for instant slash command sync
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Seed the Documentation
Load the sample docs (or your own files placed in `sample-docs/`):
```bash
npm run seed
```

### 5. Verify RAG Engine Offline
Run the automated test suite to see RAG in action in your terminal:
```bash
npm run test:rag
```

### 6. Register Commands & Launch
```bash
# Register slash commands with Discord API
npm run deploy:commands

# Start the bot in development mode
npm run dev
```

---

## 📦 Project Structure

```
docubot/
├── sample-docs/               # Markdown docs to be indexed
│   ├── getting-started.md
│   ├── configuration.md
│   └── troubleshooting.md
├── scripts/
│   ├── seed-docs.ts           # Documentation ingestion CLI
│   └── test-rag.ts            # Offline RAG query test harness
├── src/
│   ├── commands/              # Discord slash commands
│   ├── events/                # Discord gateway event handlers
│   ├── rag/                   # Chunking, embeddings, vector store & LLM synthesis
│   ├── support/               # Escalation threads & rating feedback
│   ├── types/                 # Shared TypeScript interfaces
│   ├── utils/                 # Logger & command deployment
│   ├── config.ts              # Zod environment validator
│   └── index.ts               # Main entrypoint
├── data/                      # Local SQLite database (auto-generated)
├── package.json
└── tsconfig.json
```

---

## 📄 License
MIT © FidaaYl
