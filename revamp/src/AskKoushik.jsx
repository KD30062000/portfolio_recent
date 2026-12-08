import React, { useEffect, useRef, useState } from 'react';
import './ask-koushik.css';
import { compareSavedSkills } from './job-match-fallback.js';

const configuredApi = import.meta.env.VITE_ASK_API_URL?.replace(/\/+$/, '');
const apiBase = configuredApi || (
  import.meta.env.DEV || import.meta.env.MODE === 'local-preview' ? '' : null
);

const questions = [
  {
    question: 'What did Koushik work on at Karbon?',
    answer: 'Koushik joined Karbon as a full-stack intern and progressed to Software Development Engineer I. His documented work includes 15+ REST APIs, accounting workflows, and Playwright regression tests.',
    source: { id: 'karbon-roles', title: 'Karbon Business experience', source_path: '#experience' },
  },
  {
    question: 'How did Koushik improve API performance?',
    answer: 'Koushik contributed caching to Karbon’s cash-flow analytics API. Observed response times dropped from 70–80 ms to 5–7 ms.',
    source: { id: 'karbon-cash-flow-caching', title: 'Cash-flow analytics case study', source_path: '#work' },
  },
  {
    question: 'What AI work has Koushik done?',
    answer: 'At Karbon, Koushik integrated GPT-powered invoice extraction into an event-driven React and Django workflow with human review. At Arodek, he built an OCR invoice extraction pipeline.',
    source: { id: 'karbon-invoice-extraction', title: 'Invoice processing case study', source_path: '#work' },
  },
];

const fallbackNotes = {
  timed_out: 'The AI response timed out.',
  rate_limited: 'The AI provider is temporarily rate limited.',
  unverified: 'The AI answer couldn’t be verified against its sources.',
};

function Reply({ result, onSource }) {
  if (result.status === 'offline') {
    return (
      <div className="ask-reply">
        <p>{result.faq ? 'Saved answer' : 'Live answers are unavailable. Browse the saved FAQs below.'}</p>
        {result.faq && <p>{result.faq.answer}</p>}
        {!result.faq && questions.map(faq => (
          <details key={faq.question}>
            <summary>{faq.question}</summary>
            <p>{faq.answer}</p>
          </details>
        ))}
        <Sources sources={result.faq ? [result.faq.source] : []} onSource={onSource} />
      </div>
    );
  }

  return (
    <div className="ask-reply">
      {result.status === 'no_evidence' && <p>The portfolio evidence doesn’t answer that question.</p>}
      {result.status === 'answered' && <p>{result.answer}</p>}
      {result.status === 'evidence_only' && (
        <>
          <p>{fallbackNotes[result.fallback_reason] ?? 'AI generation is unavailable.'}
            {result.sources.length > 0 && ' Here’s the relevant portfolio evidence.'}
          </p>
          {result.sources.length > 0 && (
            <ul className="ask-evidence">
              {result.sources.map(source => <li key={source.id}>{source.excerpt}</li>)}
            </ul>
          )}
        </>
      )}
      <Sources sources={result.sources} onSource={onSource} />
    </div>
  );
}

function Sources({ sources, onSource }) {
  const links = sources.filter(source => /^#[a-z0-9-]+$/.test(source.source_path));
  if (!links.length) return null;

  return (
    <ul className="ask-sources" aria-label="Portfolio sources">
      {links.map(source => (
        <li key={source.id}>
          <a href={source.source_path} onClick={() => onSource(source.source_path)}>{source.title} ↗</a>
        </li>
      ))}
    </ul>
  );
}

const sampleRole = 'We are hiring a full-stack engineer. The role requires React, Django, and Kubernetes experience.';

const matchLabels = {
  direct_match: 'Direct match',
  related_experience: 'Related experience',
  not_documented: 'Not documented',
  unassessed: 'Assessment unavailable',
};

function JobMatch({ field, onSource }) {
  const [description, setDescription] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);
  const resultArea = useRef(null);

  useEffect(() => {
    if (result) resultArea.current?.scrollTo({ top: 0 });
  }, [result]);

  async function submit(event) {
    event.preventDefault();
    if (pending || description.trim().length < 12) return;

    setPending(true);
    setResult(null);
    try {
      if (apiBase === null) throw new Error('Job Match backend unavailable');
      const response = await fetch(`${apiBase}/api/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim() }),
        signal: AbortSignal.timeout(35000),
      });
      if (!response.ok) throw new Error('Job Match request failed');
      const comparison = await response.json();
      setResult(comparison.status === 'unavailable' ? compareSavedSkills(description) : comparison);
    } catch {
      setResult(compareSavedSkills(description));
    } finally {
      setPending(false);
    }
  }

  const rows = result?.rows ?? [];
  const matched = rows.filter(row => row.status === 'direct_match');
  const related = rows.filter(row => row.status === 'related_experience');
  const missing = rows.filter(row => row.status === 'not_documented');

  return (
    <div className="match-view">
      <form className="match-form" onSubmit={submit}>
        <label htmlFor="match-description">Job description</label>
        <textarea
          id="match-description"
          ref={field}
          value={description}
          maxLength={6000}
          minLength={12}
          required
          disabled={pending}
          onChange={event => setDescription(event.target.value)}
          placeholder="Paste the role requirements…"
          rows={4}
        />
        <div className="match-actions">
          <button type="button" className="match-example" disabled={pending} onClick={() => setDescription(sampleRole)}>
            Use example
          </button>
          <button type="submit" disabled={pending || description.trim().length < 12}>Compare role</button>
        </div>
      </form>
      <div className="match-results" ref={resultArea} aria-live="polite" aria-atomic="false">
        {pending && <p>Extracting requirements and checking portfolio evidence…</p>}
        {result?.status === 'unavailable' && (
          <p>AI comparison is unavailable, and no skills from the saved list were detected. Try the example or a role with specific technologies.</p>
        )}
        {result?.status === 'no_requirements' && <p>No job requirements were found. Try pasting the role’s skills or responsibilities.</p>}
        {result?.status === 'partial' && <p>Some requirements could only be checked for matching excerpts.</p>}
        {result?.status === 'keyword_check' && <p>Saved keyword check · Covers skill names only.</p>}
        {rows.length > 0 && (
          <div className="match-overview">
            <h3>Role comparison</h3>
            <div className="match-overview-tags">
              {matched.length > 0 && <span className="match-status direct_match">{matched.length} matched</span>}
              {related.length > 0 && <span className="match-status related_experience">{related.length} related</span>}
              {missing.length > 0 && <span className="match-status not_documented">{missing.length} not documented</span>}
            </div>
          </div>
        )}
        {rows.map(row => (
          <article key={row.id} className="match-card">
            <div className="match-card-heading">
              <h3>{row.requirement}</h3>
              <span className={`match-status ${row.status}`}>
                {row.status === 'direct_match' ? 'Matched' : matchLabels[row.status]}
              </span>
            </div>
            <p>{row.reason}</p>
            {row.sources.length > 0 && (
              <details className="match-evidence">
                <summary>Portfolio evidence <span>{row.sources.length}</span></summary>
                <ul>
                  {row.sources.map(source => (
                    <li key={source.id}>
                      <strong>{source.title}</strong>
                      <p>{source.excerpt}</p>
                      {/^#[a-z0-9-]+$/.test(source.source_path) && (
                        <a href={source.source_path} onClick={() => onSource(source.source_path)}>Open portfolio section ↗</a>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

export default function AskKoushik() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('ask');
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState(false);
  const launcher = useRef(null);
  const input = useRef(null);
  const matchInput = useRef(null);
  const history = useRef(null);
  const inFlight = useRef(false);
  const nextId = useRef(0);

  useEffect(() => {
    if (open) (view === 'ask' ? input : matchInput).current?.focus();
  }, [open, view]);

  useEffect(() => {
    const log = history.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns, pending, open, view]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  function followSource(path) {
    setOpen(false);
    requestAnimationFrame(() => document.getElementById(path.slice(1))?.focus({ preventScroll: true }));
  }

  async function ask(question, faq) {
    const text = question.trim();
    if (!text || text.length > 300 || inFlight.current) return;

    const id = nextId.current++;
    const offline = { status: 'offline', faq };
    setDraft('');
    setTurns(previous => [...previous.slice(-5), { id, question: text, result: apiBase === null ? offline : null }]);
    if (apiBase === null) return;

    inFlight.current = true;
    setPending(true);
    let result = offline;
    try {
      const response = await fetch(`${apiBase}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text }),
        signal: AbortSignal.timeout(35000),
      });
      if (response.ok) result = await response.json();
    } catch {
      // Saved answers are available whenever the backend cannot respond.
    } finally {
      setTurns(previous => previous.map(turn => turn.id === id ? { ...turn, result } : turn));
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <div className="ask-widget">
      <section
        id="ask-panel"
        hidden={!open}
        className="ask-panel"
        role="dialog"
        aria-labelledby="ask-title"
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            close();
          }
        }}
      >
        <header className="ask-header">
          <div>
            <h2 id="ask-title">Ask Koushik</h2>
            <p>Explore my work, skills, and experience.</p>
          </div>
          <button type="button" className="ask-close" aria-label="Close Ask Koushik" onClick={close}>×</button>
        </header>
        <div className="ask-view-picker" role="group" aria-label="Choose a portfolio tool">
          <button type="button" aria-pressed={view === 'ask'} onClick={() => setView('ask')}>Ask</button>
          <button type="button" aria-pressed={view === 'match'} onClick={() => setView('match')}>Job Match</button>
        </div>
        <div className="ask-view" hidden={view !== 'ask'}>
          <div ref={history} className="ask-history" role="log" aria-label="Conversation" tabIndex={0}>
            {turns.map(({ id, question, result }) => (
              <div className="ask-turn" key={id}>
                <p className="ask-question">{question}</p>
                {result ? <Reply result={result} onSource={followSource} /> : <p className="ask-loading">Looking up portfolio evidence…</p>}
              </div>
            ))}
          </div>
          <div className="ask-prompts" aria-label="Suggested questions">
            {questions.map(faq => (
              <button key={faq.question} type="button" disabled={pending} onClick={() => ask(faq.question, faq)}>
                {faq.question}
              </button>
            ))}
          </div>
          <form className="ask-form" onSubmit={event => { event.preventDefault(); ask(draft); }}>
            <input
              ref={input}
              type="text"
              aria-label="Your question"
              placeholder="Ask about my work…"
              autoComplete="off"
              maxLength={300}
              value={draft}
              onChange={event => setDraft(event.target.value)}
            />
            <button type="submit" disabled={pending || !draft.trim()}>Send</button>
          </form>
        </div>
        <div className="ask-view" hidden={view !== 'match'}>
          <JobMatch field={matchInput} onSource={followSource} />
        </div>
      </section>
      <button
        ref={launcher}
        type="button"
        className="ask-launcher"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? 'ask-panel' : undefined}
        onClick={() => open ? close() : setOpen(true)}
      >
        <span aria-hidden="true">✦</span> Ask Koushik
      </button>
    </div>
  );
}
