# Koushik Das portfolio

An editable React and Vite project. The previous portfolio remains in the parent directory.

Use Node.js 20.19+ on the 20.x line or 22.12+.

```sh
npm ci
npm run dev
```

Update the copy in `src/main.jsx` and the layout in `src/styles.css`. Replace `public/Koushik_Das_CV.pdf` to update the résumé download.

Run `npm run build` and publish the contents of `dist/` when ready. Run `npm run preview` to check the built site locally.

## Phase 1 — Local portfolio knowledge API

From this directory, with Docker running:

```sh
docker compose up --build --wait
docker compose exec api python -m portfolio_api.ingest
curl -fsS http://127.0.0.1:8000/health
curl -fsSG http://127.0.0.1:8000/api/evidence --data-urlencode 'q=cash-flow caching'
```

Open `http://127.0.0.1:8000/` for the visual search page. Click **Cash-flow caching**, **Playwright**, or **Kubernetes** to try the same API without reading JSON.

The search should return `karbon-cash-flow-caching` and its `#work` source link.
Interactive API docs are at `http://127.0.0.1:8000/docs`. Try `Kubernetes`
as a second query to check that an undocumented term returns an empty list.

The initial search checkpoint can run without a Gemini API key. The current
ingestion command also prepares the local models described under Hybrid search.

To add or edit a public story, update `backend/knowledge/portfolio.json` and run
the import command again. The JSON is the complete approved snapshot: removing
an entry from it removes that entry from search on the next successful import.
The import is transactional and safe to run repeatedly.

To verify storage survives a stop and restart, run `docker compose down` and
`docker compose up --wait`, then repeat the search without re-importing. The named
database volume retains the evidence. The API listens only on localhost.

## Phase 2 — Ask Koushik

Open the same local page at `http://127.0.0.1:8000/`. **Search evidence**
still runs keyword search. **Ask AI** accepts a question and displays an answer
with its portfolio sources, or relevant excerpts if generation is unavailable.

To enable live generation, copy `.env.example` to `.env` in this directory,
add a Gemini API key from Google AI Studio, and restart the API:

```sh
cp -n .env.example .env
# Edit .env with your free-tier Gemini project key.
docker compose up --build --wait
```

Use a model available on your Gemini project's free tier and leave paid billing
disabled to stay at $0. The default model is `gemini-3.1-flash-lite`. Change
`AI_MODEL` in `.env` if needed. The key stays in the backend environment.
With no key, the API still returns evidence for documented questions.

Try **API performance** for sourced evidence and **Kubernetes ownership** for the
insufficient-evidence response. Phase 2 is local and handles each question independently.

## Phase 3 — Test the portfolio widget locally

From this directory, start the Phase 2 API and the React dev server:

```sh
docker compose up --build --wait
npm run dev
```

Open the Vite address and click **Ask Koushik**. With a Gemini key configured,
ask about Karbon API performance and follow the source link. Ask about a
Kubernetes migration to check the insufficient-evidence response. To check
saved FAQs, run `docker compose stop api`, ask a suggested question, then restore
the API with `docker compose up --wait`.

Vite proxies local requests to the Docker API on port 8000. For a built local
preview, run `npm run build -- --mode local-preview` and `npm run preview`.
Regular production builds show saved FAQs unless a public backend is explicitly
configured via `VITE_ASK_API_URL`. A future public API needs an allowed frontend
origin and request limits before that setting is enabled. Keep provider keys in
the backend's environment.

## Phase 4 — Test Job Match locally

Start the API and React dev server as in Phase 3. Open **Ask Koushik → Job Match**,
click **Use example**, then **Compare role**. With the Gemini key configured,
expect documented React and Django matches and no documented Kubernetes match.

Job Match extracts up to eight requirements, searches the same approved evidence
database, and shows an assessment per requirement with links. Assessment can
fall back to candidate excerpts if the model becomes unavailable after extracting
requirements. The app does not persist submitted job descriptions. Gemini receives
the description for extraction, then receives extracted requirements and relevant
portfolio excerpts for the assessment. Use public job descriptions for testing.

If the role comparison service is unavailable, the widget checks recognized skill names against the saved, bundled portfolio evidence. It labels these results **Saved keyword check**. Open **Portfolio evidence** beneath a skill to see the excerpts and source links.

## Hybrid search

From this directory, rebuild the API and reindex the approved snapshot:

```sh
docker compose up --build --wait
docker compose exec api python -m portfolio_api.ingest
docker compose exec api python -m portfolio_api.evaluate_retrieval
```

The first import downloads two small open models into the Docker model cache.
Ingestion stores BGE small embeddings in PostgreSQL. Search combines full-text
matches with pgvector candidates, and a local MiniLM reranker filters the vector
candidates before they can reach the model. Searches use the cached local models
and fall back to keywords if either one is unavailable. Gemini is still only
used for generating answers and job-match assessments.

Open `http://127.0.0.1:8000/` and search for **Have you made a dashboard load
faster?**. The cash-flow analytics case study should appear. Search for
**Have you led a Kubernetes migration?** to verify the empty state. The
relevance cutoffs are calibrated for the current portfolio snapshot. Re-run
the evaluation when adding substantial new evidence.

### Broad portfolio questions

Ask AI first looks up evidence relevant to the question. Gemini can request one
broader portfolio overview for questions about overall strengths or ability, and
then answer with links to the approved evidence. Try **How would you rate
Koushik as a developer out of 10?** for a qualitative assessment and **Did
Koushik lead a Kubernetes migration?** for an undocumented claim. A broad
assessment can take two Gemini requests.
