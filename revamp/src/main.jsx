import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import AskKoushik from './AskKoushik.jsx';

const resume = import.meta.env.BASE_URL + 'Koushik_Das_CV.pdf';
const email = 'mailto:koushikdas9831@gmail.com';

const work = [
  {
    title: 'AI-assisted invoice processing',
    category: 'Document automation',
    description: 'Integrated GPT-powered bill and invoice extraction across React and Django services. An event-driven workflow returns structured data for a person to review before it is used.',
    detail: 'Structured extraction took about 2–3 minutes. Manual bill creation took 5–10 minutes.',
    tags: ['React', 'Django', 'OpenAI GPT'],
    visual: 'invoice',
  },
  {
    title: 'Faster cash-flow analytics',
    category: 'API performance',
    description: 'Contributed caching to the cash-flow analytics API. Observed response times dropped from 70–80 ms to 5–7 ms.',
    tags: ['Python', 'Django REST Framework', 'Caching'],
    visual: 'latency',
  },
  {
    title: 'One table architecture for six implementations',
    category: 'Frontend architecture',
    description: 'Consolidated six legacy tables into a reusable TanStack Table implementation. Row virtualization and cursor-based pagination supported interfaces with up to 5,000 records.',
    tags: ['React', 'TypeScript', 'TanStack Table'],
    visual: 'tables',
  },
];

const experience = [
  {
    company: 'Karbon Business',
    location: 'Bengaluru, Karnataka',
    roles: [
      { title: 'Software Development Engineer I', dates: 'Jul 2025 – Nov 2026', points: [
        'Built and optimized 15+ REST APIs for accounting workflows, with query filtering and serializer validation.',
        'Shipped inventory allocation, reconciliation, and GST/ITC features with React, Next.js, and Django.',
        'Developed and maintained 150+ Playwright end-to-end tests and automated scheduled regression runs with Docker and Allure reports.',
      ] },
      { title: 'Full-Stack Developer Intern', dates: 'Jan 2025 – Jun 2025', points: [
        'Built invoice and customer/vendor features and Django REST APIs for accounts payable and receivable. Converted to a full-time engineering role.',
      ] },
    ],
  },
  {
    company: 'Arodek Technology',
    location: 'Kolkata, West Bengal',
    roles: [
      { title: 'Associate Consultant · Intern to full-time', dates: 'Apr 2022 – Jul 2023', points: [
        'Built an OCR pipeline that turned invoice PDFs and images into structured JSON using Python and Tesseract.',
        'Automated invoice processing and SAP data transfer with Power Automate and validated extraction against 50+ invoices.',
      ] },
    ],
  },
];

function ProjectVisual({ type }) {
  if (type === 'invoice') {
    return (
      <div className="project-visual invoice-flow" aria-label="Invoice processing flow">
        <span>Upload</span><span aria-hidden="true">→</span>
        <span>Extract</span><span aria-hidden="true">→</span><span>Review</span>
      </div>
    );
  }

  if (type === 'latency') {
    return (
      <div className="project-visual latency" aria-label="Observed API latency before and after caching">
        <div><span>Before</span><span className="bar before" aria-hidden="true"></span><strong>70–80 ms</strong></div>
        <div><span>After</span><span className="bar after" aria-hidden="true"></span><strong>5–7 ms</strong></div>
      </div>
    );
  }

  return (
    <div className="project-visual table-flow">
      <span><strong>6</strong> legacy tables</span><span aria-hidden="true">→</span>
      <span><strong>1</strong> reusable implementation</span>
    </div>
  );
}

function SelectedWork() {
  return (
    <section id="work" className="section" tabIndex={-1}>
      <div className="section-heading">
        <h2>Selected work</h2>
        <p>Accounting software at Karbon Business</p>
      </div>
      <div className="work-grid">
        {work.map(({ title, category, description, detail, tags, visual }) => (
          <article className="work-card" key={title} onPointerMove={moveReflection}>
            <ProjectVisual type={visual} />
            <div className="card-body">
              <p className="label">{category}</p>
              <h3>{title}</h3>
              <p>{description}</p>
              {detail && <p className="case-detail">{detail}</p>}
              <ul className="tags" aria-label="Technologies">
                {tags.map(tag => <li key={tag}>{tag}</li>)}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="section" tabIndex={-1}>
      <h2>Experience</h2>
      {experience.map(({ company, location, roles }) => (
        <article className="company" key={company}>
          <div><h3>{company}</h3><p>{location}</p></div>
          <div>{roles.map(({ title, dates, points }) => (
            <div className="role" key={title}>
              <div className="role-heading"><h4>{title}</h4><span>{dates}</span></div>
              <ul>{points.map(point => <li key={point}>{point}</li>)}</ul>
            </div>
          ))}</div>
        </article>
      ))}
    </section>
  );
}

function moveReflection(event) {
  const surface = event.currentTarget;
  const bounds = surface.getBoundingClientRect();
  surface.style.setProperty('--reflection-x', `${event.clientX - bounds.left}px`);
  surface.style.setProperty('--reflection-y', `${event.clientY - bounds.top}px`);
}

function App() {
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('entered');
        observer.unobserve(target);
      }
    }, { threshold: 0.12 });

    document.querySelectorAll('.work-card, .company, .background').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="header wrap" id="top">
        <a className="brand" href="#top">Koushik Das</a>
        <nav aria-label="Main navigation">
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main id="main" className="wrap" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-identity">
            <p className="label">Full-stack software engineer</p>
            <h1 id="hero-title">Koushik <br />Das<span>.</span></h1>
            <div className="name-reflection" aria-hidden="true">Das<span>.</span></div>
          </div>
          <div className="hero-intro">
            <p>I build accounting and document automation software with React, TypeScript, Python, and Django.</p>
            <div className="actions">
              <a className="button primary" href="#work">View selected work <span aria-hidden="true">↓</span></a>
              <a className="button" href={resume} download>Download résumé <span aria-hidden="true">↗</span></a>
            </div>
            <a className="email-link" href={email}>Email me <span aria-hidden="true">↗</span></a>
          </div>
          <dl className="metrics">
            <div><dt>Cash-flow API latency</dt><dd>70–80 ms <span>→</span> 5–7 ms</dd></div>
            <div><dt>REST APIs built and optimized</dt><dd>15+</dd></div>
            <div><dt>Playwright end-to-end tests</dt><dd>150+</dd></div>
          </dl>
        </section>
        <SelectedWork />
        <Experience />
        <section className="section background" aria-label="Technical skills and education">
          <div>
            <h2>Technical skills</h2>
            <dl className="skills">
              <div><dt>Frontend</dt><dd>TypeScript, React, Next.js, TanStack Table</dd></div>
              <div><dt>Backend</dt><dd>Python, Django REST Framework, SQL, PostgreSQL, REST APIs</dd></div>
              <div><dt>Automation</dt><dd>OpenAI GPT, OCR, Playwright, Docker, GitHub, Allure</dd></div>
              <div><dt>Infrastructure</dt><dd>AWS EC2 and S3, Nginx, Sentry</dd></div>
            </dl>
          </div>
          <div>
            <h2>Education</h2>
            <ul className="education">
              <li><strong>Master of Computer Applications</strong><br />CHRIST (Deemed to be University) · 2025</li>
              <li><strong>B.Sc. (Honours) in Computer Science</strong><br />Asutosh College, University of Calcutta · 2022</li>
            </ul>
          </div>
        </section>
        <section className="section personal">
          <h2>Earlier projects</h2>
          <ul className="contact-links">
            <li><a href="https://github.com/KD30062000/My_Chatbot">Multimodal Chatbot</a></li>
            <li><a href="https://github.com/KD30062000/HUB">ChristiteHub</a></li>
          </ul>
        </section>
      </main>
      <footer id="contact">
        <div className="wrap contact">
          <h2>Get in touch</h2>
          <a className="contact-email" href={email}>koushikdas9831@gmail.com</a>
          <div className="contact-links">
            <a href="https://linkedin.com/in/koushik-das-507a65237">LinkedIn</a>
            <a href="https://github.com/KD30062000">GitHub</a>
            <a href={resume} download>Download résumé</a>
          </div>
        </div>
      </footer>
      <AskKoushik />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
