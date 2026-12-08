import React, { useEffect, useRef, useState } from 'react';
import './ask-koushik.css';

const configuredApi = import.meta.env.VITE_ASK_API_URL?.replace(/\/+$/, '');
const endpoint = configuredApi
  ? `${configuredApi}/api/ask`
  : import.meta.env.DEV || import.meta.env.MODE === 'local-preview'
    ? '/api/ask'
    : null;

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
          <p>AI generation is unavailable. Here’s the relevant portfolio evidence.</p>
          <ul className="ask-evidence">
            {result.sources.map(source => <li key={source.id}>{source.excerpt}</li>)}
          </ul>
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

export default function AskKoushik() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState(false);
  const launcher = useRef(null);
  const input = useRef(null);
  const history = useRef(null);
  const inFlight = useRef(false);
  const nextId = useRef(0);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    const log = history.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns, pending, open]);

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
    setTurns(previous => [...previous.slice(-5), { id, question: text, result: endpoint ? null : offline }]);
    if (!endpoint) return;

    inFlight.current = true;
    setPending(true);
    let result = offline;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text }),
        signal: AbortSignal.timeout(20000),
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
      {open && (
        <section
          id="ask-panel"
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
        </section>
      )}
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
