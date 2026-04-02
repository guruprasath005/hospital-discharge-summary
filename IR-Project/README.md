# Document Search Engine

A full-stack search engine that retrieves relevant documents using **TF-IDF** weighting and **cosine similarity**. Upload documents, search with natural queries, and get ranked results with highlighted snippets.

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Backend  | Python 3.8+ · FastAPI · SQLAlchemy  |
| Frontend | React 19 · TypeScript · Vite · MUI  |
| Search   | NLTK · scikit-learn (TF-IDF)        |
| Database | PostgreSQL                          |

## Quick Start

### Prerequisites

- Python 3.8+
- Node.js 18+

### 1. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -c "import nltk; nltk.download('stopwords'); nltk.download('punkt'); nltk.download('wordnet');"
```

Optional `backend/.env`:

```env
# Omit DATABASE_URL to use SQLite (works out of the box).
# For PostgreSQL: DATABASE_URL=postgresql+asyncpg://USER:PASSWORD@localhost:5432/document_search_db
DEBUG=True
```

Tables are created automatically on first run. Start the backend:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Start the frontend:

```bash
npm run dev
```

### 4. Run Everything (Start Script)

From the project root:

```bash
./start.sh
```

This starts the backend and frontend. Open **http://localhost:5173** in your browser.

---

## Project Structure

```
IR-Project/
├── backend/
│   ├── app/
│   │   ├── api/          # REST routes (documents, search)
│   │   ├── core/         # Config, DB, shared services
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   └── services/     # TF-IDF, preprocessing, search
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/   # SearchBar, SearchResultCard, etc.
│   │   ├── pages/        # Home
│   │   └── services/     # API client
│   ├── package.json
│   └── .env
├── start.sh              # Start backend + frontend
└── README.md
```

## Features

- **Document upload** — Text or file (TXT, PDF)
- **TF-IDF search** — Tokenization, stopwords, stemming
- **Ranked results** — Cosine similarity, top-k configurable
- **Snippets** — Query terms highlighted in previews
- **Stats** — Document count, vocabulary size, index health

## API

| Endpoint                    | Method | Description          |
|----------------------------|--------|----------------------|
| `/api/v1/search/query`     | POST   | Search documents     |
| `/api/v1/documents/`       | POST   | Create document      |
| `/api/v1/documents/`      | GET    | List documents       |
| `/api/v1/documents/reindex` | POST | Reindex all          |
| `/health`                 | GET    | Health check         |
| `/docs`                   | GET    | Swagger UI           |

## License

MIT
