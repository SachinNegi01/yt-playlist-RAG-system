# YouTube Playlist RAG System — Backend

A backend system that lets users submit a YouTube playlist URL, processes every video's transcript into searchable semantic chunks, and answers natural-language questions by returning the most relevant video and timestamp — without any paid LLM or embedding API.

This project implements a Retrieval-Augmented Generation (RAG) pipeline end-to-end: data ingestion → chunking → embedding → vector storage → semantic retrieval.

---

## Table of Contents

- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Folder Structure](#folder-structure)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Middleware](#middleware)
- [Design Decisions](#design-decisions)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)

---

## How It Works

1. A user submits a public YouTube playlist URL.
2. The backend fetches every video in the playlist using the **YouTube Data API v3** (with pagination, so playlists of any size are supported).
3. For each video, the transcript (with per-segment timestamps) is fetched.
4. The transcript is split into ~30-second **chunks**, each retaining its start and end timestamp.
5. Each chunk's text is converted into a **384-dimensional embedding vector** using a locally-run transformer model (no external API call, no cost).
6. Chunks are immediately persisted to MongoDB (one at a time, to keep memory usage flat regardless of video length).
7. When a user asks a question about a processed playlist, the query itself is embedded using the same model.
8. **Cosine similarity** is computed between the query embedding and every stored chunk embedding for that playlist.
9. The top-matching chunks are returned, each with its source video ID and exact timestamp — enough to jump straight to the relevant moment in the video.

---

## Architecture

```
Client (Postman / Frontend)
        │
        ▼
 Express REST API
   ├── POST /api/playlist   → ingestion pipeline
   └── POST /api/query      → retrieval pipeline
        │
        ▼
┌───────────────────────────────────────────┐
│               Service Layer                │
│                                             │
│  youtube.service.js      → YouTube Data API│
│  videoTranscript.service.js → transcript    │
│  videoChunking.service.js → time-windowed   │
│                              chunking       │
│  embedding.service.js    → local embeddings │
│  videoProcessor.service.js → orchestrator   │
│  query.service.js        → semantic search  │
└───────────────────────────────────────────┘
        │
        ▼
     MongoDB Atlas
  (Playlist → Video → Chunk, normalized)
```

### Ingestion Pipeline (`POST /api/playlist`)

```
Playlist URL
  → extract playlist ID
  → check MongoDB for existing record (avoids reprocessing)
  → fetch all videos (YouTube Data API, paginated)
  → for each video:
      → fetch transcript
      → chunk transcript into ~30s windows
      → for each chunk:
          → generate embedding
          → save chunk to MongoDB immediately
```

### Retrieval Pipeline (`POST /api/query`)

```
User question + playlist ID
  → embed the question
  → fetch all chunks belonging to that playlist
  → compute cosine similarity (question vector vs. every chunk vector)
  → sort by similarity, descending
  → return top-K matches (video ID, timestamp, text, similarity score)
```

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Runtime | Node.js | JavaScript server runtime |
| Framework | Express 5 | REST API routing and middleware |
| Database | MongoDB Atlas (free tier) | Document storage for playlists, videos, chunks |
| ODM | Mongoose | Schema modeling and queries |
| External API | YouTube Data API v3 | Playlist and video metadata |
| Transcript extraction | `youtube-transcript` | Timestamped captions |
| Embeddings | `@xenova/transformers` (`Xenova/all-MiniLM-L6-v2`) | Local, free, 384-dim sentence embeddings |
| HTTP Client | Axios | Calling the YouTube Data API |
| Config | dotenv | Environment variable management |
| CORS | cors | Cross-origin request handling |
| Dev tooling | nodemon | Auto-restart during development |

**Note on embeddings:** This project deliberately avoids paid embedding APIs (e.g. OpenAI). Embeddings are generated locally via a pre-trained transformer model running inside the Node.js process, making the entire pipeline free to run regardless of usage volume.

**Note on vector search:** Given the project's scale (hundreds to a few thousand chunks per playlist), similarity search is done with a manually implemented cosine similarity function over chunks fetched from MongoDB, rather than a dedicated vector database (e.g. Pinecone). At this scale, brute-force comparison runs in milliseconds; a dedicated vector database would only become necessary at a much larger scale (hundreds of thousands+ vectors).

---

## Folder Structure

```
Backend/
├── src/
│   ├── db/
│   │   └── db.js                      # MongoDB connection logic
│   ├── models/
│   │   ├── Playlist.js                # Playlist schema
│   │   ├── Video.js                   # Video schema
│   │   └── Chunk.js                   # Chunk + embedding schema
│   ├── services/
│   │   ├── youtube.service.js         # YouTube Data API integration
│   │   ├── videoTranscript.service.js # Transcript fetching
│   │   ├── videoChunking.service.js   # Time-windowed chunking logic
│   │   ├── embedding.service.js       # Local embedding generation
│   │   ├── videoProcessor.service.js  # Orchestrates the full ingestion pipeline
│   │   └── query.service.js           # Embedding + cosine similarity retrieval
│   ├── routes/
│   │   ├── playlist.routes.js         # POST /api/playlist
│   │   └── query.routes.js            # POST /api/query
│   └── utils/
│       ├── extractPlaylist.js         # Extracts playlist ID from a URL
│       └── cosineSimilarity.js        # Vector similarity math
├── app.js                             # Express app configuration
├── server.js                          # Entry point — connects DB, starts server
├── .env                                # Environment variables (not committed)
├── .env.example                       # Template for required environment variables
├── .gitignore
├── package.json
└── README.md
```

---

## Database Schema

Three normalized MongoDB collections, related via Mongoose references:

### `Playlist`
| Field | Type | Notes |
|---|---|---|
| `playlistId` | String | YouTube's playlist ID, unique — prevents reprocessing |
| `url` | String | Original submitted URL |
| `title` | String | Playlist title |
| `channelTitle` | String | Channel that owns the playlist |

### `Video`
| Field | Type | Notes |
|---|---|---|
| `playlist` | ObjectId → Playlist | Parent reference |
| `videoId` | String | YouTube video ID |
| `title` | String | Video title |

### `Chunk`
| Field | Type | Notes |
|---|---|---|
| `video` | ObjectId → Video | Parent reference |
| `playlist` | ObjectId → Playlist | Denormalized for fast playlist-scoped queries |
| `text` | String | Combined transcript text for this time window |
| `startTime` | Number | Start timestamp (seconds) |
| `endTime` | Number | End timestamp (seconds) |
| `embedding` | [Number] | 384-dimensional vector |

**Why three collections instead of one:** Separating playlist, video, and chunk data avoids duplicating video/playlist metadata across hundreds of chunk documents, and allows independent status tracking per video (e.g. if one video's transcript is disabled, it doesn't affect the rest of the playlist).

---

## API Reference

### `POST /api/playlist`

Processes a YouTube playlist — fetches videos, transcripts, generates embeddings, and stores everything. If the playlist has already been processed, it returns the existing record instead of reprocessing.

**Request Body:**
```json
{
  "url": "https://www.youtube.com/playlist?list=PLxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
}
```

**Response — 200 OK:**
```json
{
  "message": "playlist processed successfully",
  "playlist": {
    "_id": "6b34a251defaf9bfe55d69d2",
    "playlistId": "PLxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
    "url": "https://www.youtube.com/playlist?list=PLxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
    "title": "Untitled Playlist",
    "createdAt": "2026-12-30T06:18:57.810Z",
    "updatedAt": "2026-12-30T06:18:57.810Z"
  }
}
```

> **Important:** Save the returned `_id` — it is required as `playlistId` in the `/api/query` request below. This is MongoDB's internal document ID, not YouTube's playlist ID.

**Response — 500 Internal Server Error:**
```json
{ "error": "<error message>" }
```

---

### `POST /api/query`

Answers a natural-language question about a previously processed playlist by returning the most semantically relevant chunks.

**Request Body:**
```json
{
  "playlistId": "6b34a251defaf9bfe55d69d2",
  "question": "what does the speaker say about their hobby"
}
```

| Field | Required | Notes |
|---|---|---|
| `playlistId` | Yes | The MongoDB `_id` returned by `/api/playlist` |
| `question` | Yes | Natural-language query |

**Response — 200 OK:**
```json
{
  "results": [
    {
      "videoId": "abc123xyz",
      "videoTitle": "Band 6 | IELTS Speaking test sample – Part 3",
      "text": "we've been talking about a hobby that you enjoy...",
      "startTime": 0.68,
      "similarity": 0.6401
    }
  ]
}
```

**Response — 400 Bad Request** (missing `playlistId`):
```json
{ "error": "playlistId is required" }
```

---

## Setup & Installation

### Prerequisites
- Node.js (v18+ recommended)
- A MongoDB Atlas account (free tier is sufficient)
- A Google Cloud project with the **YouTube Data API v3** enabled

### 1. Clone the repository
```bash
git clone https://github.com/SachinNegi01/yt-playlist-RAG-system
cd Backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables
Create a `.env` file in the root directory (see [Environment Variables](#environment-variables) below for the required keys). Use `.env.example` as a template.

### 4. Get a YouTube Data API key
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Navigate to **APIs & Services → Library**, search for **YouTube Data API v3**, and enable it
4. Go to **Credentials → Create Credentials → API Key**
5. Restrict the key to **YouTube Data API v3** only (recommended for security)
6. Copy the key into your `.env` file

### 5. Set up MongoDB Atlas
1. Create a free cluster at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a database user and allow network access (e.g. `0.0.0.0/0` for development)
3. Copy the connection string into your `.env` file

### 6. Run the server
```bash
# development (auto-restart on file changes)
npx nodemon server.js

# or plain node
node server.js
```

You should see:
```
Database Connected Successfully
Server running on port <PORT>
```

### 7. Test with Postman (or any HTTP client)
Send a `POST` request to `http://localhost:<PORT>/api/playlist` with a playlist URL in the body, then use the returned `_id` to query `http://localhost:<PORT>/api/query`.

> The first request will be slower than usual — the embedding model (~90 MB) is downloaded and cached locally on first use.

---

## Environment Variables

Create a `.env` file with the following keys:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
YT_playlist_key=your_youtube_data_api_key
```

| Variable | Description |
|---|---|
| `PORT` | Port the Express server listens on |
| `MONGO_URI` | MongoDB Atlas connection string |
| `YT_playlist_key` | YouTube Data API v3 key |

**Never commit `.env` to version control.** It is excluded via `.gitignore`. A `.env.example` file (with placeholder values) is included instead, so collaborators know which variables to set.

---

## Middleware

| Middleware | Purpose |
|---|---|
| `express.json()` | Parses incoming JSON request bodies |
| `cors()` | Allows cross-origin requests (needed for a separately hosted frontend) |
| Per-route `try/catch` | Each route handler catches errors locally and responds with a relevant status code, rather than crashing the server |
| Per-video `try/catch` (inside the processor) | If one video in a playlist fails (e.g. transcripts disabled), processing continues for the remaining videos instead of aborting the entire playlist |

---

## Design Decisions

- **Local embeddings over paid APIs:** Chosen to keep the system free to run at any scale, and to demonstrate the ability to integrate open-source ML models directly rather than depending entirely on third-party inference APIs.
- **MongoDB over a dedicated vector database:** At the dataset sizes this project targets (hundreds to low thousands of chunks per playlist), brute-force cosine similarity is fast enough that a specialized vector database (e.g. Pinecone) would add operational complexity without a meaningful performance benefit.
- **Immediate per-chunk persistence instead of in-memory accumulation:** Earlier versions of the pipeline accumulated all chunks (with embeddings) in a single in-memory array before saving, which caused a JavaScript heap-overflow crash when processing very long videos (multi-hour transcripts generating hundreds of chunks). The pipeline was redesigned to write each chunk to MongoDB immediately after its embedding is generated, keeping memory usage constant regardless of video length.
- **Duplicate-playlist check:** Before processing, the system checks whether a playlist's YouTube ID already exists in the database. If so, it returns the existing record instead of reprocessing — saving YouTube API quota and embedding compute time.
- **Three normalized collections (Playlist, Video, Chunk):** Avoids repeating playlist/video metadata across every chunk document, and allows independent failure handling per video.

---

## Known Limitations

- **Synchronous processing:** A playlist is fully processed within a single request-response cycle. For very large or long-duration playlists, this can mean a long wait before the client receives a response. A production version would move this to a background job/queue (e.g. BullMQ) with a status-polling endpoint.
- **No input validation layer yet:** Malformed URLs or missing fields are currently caught only by generic error handling, not dedicated validation middleware (e.g. Joi, express-validator).
- **Playlist title is a placeholder:** The playlist's real title/channel (available via the YouTube Data API) is not yet persisted — currently stored as `"Untitled Playlist"`.
- **No authentication:** Any client with network access to the API can submit playlists or run queries. Not intended for public deployment as-is.

---

## Future Improvements

- Move playlist processing to an asynchronous background job with a status field (`pending` → `processing` → `completed`/`failed`) and a polling endpoint.
- Add request validation middleware.
- Persist real playlist title and channel metadata.
- Add rate limiting to protect the YouTube API quota and embedding compute from abuse.
- Add a reranking step (cross-encoder model) for higher retrieval precision, if/when the dataset scale justifies it.
- Swap MongoDB-based similarity search for a dedicated vector database if the dataset grows to a scale where brute-force search becomes a bottleneck.

---

## License

This project was built for educational and portfolio purposes.
