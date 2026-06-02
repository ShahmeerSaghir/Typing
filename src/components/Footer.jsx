/**
 * Footer.jsx — SEO-optimized footer with FAQ rich snippets.
 * The FAQ content mirrors the JSON-LD schema in index.html.
 * Designed for Google Featured Snippets extraction.
 */
import React, { useState } from 'react';

const FAQ_ITEMS = [
  {
    id: 'faq-wpm-calc',
    question: 'How is WPM calculated?',
    answer:
      'WPM (Words Per Minute) is calculated by dividing the number of correctly typed characters by 5 ' +
      '(the standard average word length), then dividing by the elapsed time in minutes. ' +
      'TypeFlow displays both raw WPM (all keystrokes) and net WPM (after subtracting error penalties) ' +
      'for a complete picture of your typing performance.',
  },
  {
    id: 'faq-improve-speed',
    question: 'How to increase typing speed?',
    answer:
      'To improve your typing speed: (1) Practice touch typing with all 10 fingers using home-row position, ' +
      '(2) Focus on accuracy first — speed follows naturally, (3) Use TypeFlow\'s key heatmap to identify ' +
      'your weakest keys and drill those specifically, (4) Practice consistently for 15–20 minutes daily, ' +
      '(5) Use the multiplayer mode to add competitive motivation.',
  },
  {
    id: 'faq-good-speed',
    question: 'What is a good typing speed?',
    answer:
      'The global average typing speed is around 40 WPM. Office professionals typically type 60–75 WPM. ' +
      'Speeds above 80 WPM are excellent, and scores above 100 WPM place you in the top 1% of typists. ' +
      'Competitive typists and stenographers can exceed 150–200 WPM.',
  },
  {
    id: 'faq-raw-vs-net',
    question: 'What is the difference between raw WPM and net WPM?',
    answer:
      'Raw WPM counts every keystroke you make, including errors. Net WPM subtracts an error penalty ' +
      '(typically 1 WPM per uncorrected mistake) to reflect your effective, accurate typing speed. ' +
      'A high net WPM close to raw WPM indicates excellent accuracy.',
  },
  {
    id: 'faq-accuracy',
    question: 'Why does accuracy matter more than speed?',
    answer:
      'Accuracy is the foundation of fast typing. Correcting errors takes time and disrupts your flow. ' +
      'A typist at 70 WPM with 99% accuracy is more productive than one at 90 WPM with 85% accuracy ' +
      'because constant backspacing eliminates the speed advantage.',
  },
];

function FAQItem({ item }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      id={item.id}
      className="border-b"
      style={{ borderColor: 'var(--bg-elevated)' }}
      itemScope
      itemType="https://schema.org/Question"
    >
      <button
        className="w-full text-left py-4 flex items-center justify-between gap-4 transition-colors duration-150"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`${item.id}-answer`}
        style={{ color: open ? 'var(--neon-yellow)' : 'var(--text-primary)' }}
      >
        <span
          className="text-sm font-semibold leading-snug"
          itemProp="name"
        >
          {item.question}
        </span>
        <span
          className="text-lg flex-shrink-0 transition-transform duration-200"
          style={{ transform: open ? 'rotate(45deg)' : 'none', color: 'var(--text-muted)' }}
          aria-hidden="true"
        >
          +
        </span>
      </button>

      <div
        id={`${item.id}-answer`}
        className="overflow-hidden transition-all duration-300"
        style={{ maxHeight: open ? '300px' : '0' }}
        itemScope
        itemType="https://schema.org/Answer"
        itemProp="acceptedAnswer"
      >
        <p
          className="pb-4 text-sm leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
          itemProp="text"
        >
          {item.answer}
        </p>
      </div>
    </div>
  );
}

export default function Footer() {
  return (
    <footer
      id="site-footer"
      className="mt-24 border-t"
      style={{ borderColor: 'var(--bg-elevated)' }}
      aria-label="Site footer"
    >
      <div className="max-w-6xl mx-auto px-6 py-16">

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-16">
          {/* ── Brand column ── */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">⌨️</span>
              <span className="text-xl font-bold gradient-text">TypeFlow</span>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              The professional typing speed tester built for power users, developers, and competitive
              typists. Free forever. No account required.
            </p>
          </div>

          {/* ── Features column ── */}
          <div>
            <h3 className="text-sm font-semibold mb-4 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Features
            </h3>
            <ul className="space-y-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              {[
                'Real-time WPM tracking',
                'Character-level accuracy',
                'Key heatmap analytics',
                'Global leaderboards',
                'Multiplayer races',
                'Achievement badges',
                'Words, Quotes, Code modes',
                'Dark theme optimized',
              ].map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span style={{ color: 'var(--neon-yellow)' }}>›</span>
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {/* ── Quick stats column ── */}
          <div>
            <h3 className="text-sm font-semibold mb-4 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Community Stats
            </h3>
            <div className="space-y-3">
              {[
                { label: 'Tests completed today', value: '48,291' },
                { label: 'Average WPM globally', value: '58' },
                { label: 'Top WPM record', value: '214' },
                { label: 'Active players now', value: '1,342' },
              ].map((s) => (
                <div key={s.label} className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.label}</span>
                  <span className="text-sm font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                    {s.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── FAQ Section ── */}
        <section
          id="faq-section"
          aria-labelledby="faq-heading"
          itemScope
          itemType="https://schema.org/FAQPage"
        >
          <h2
            id="faq-heading"
            className="text-xl font-bold mb-2"
            style={{ color: 'var(--text-primary)' }}
          >
            Frequently Asked Questions
          </h2>
          <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
            Everything you need to know about typing speed, WPM calculation, and how to improve.
          </p>

          <div
            className="rounded-2xl p-2"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-elevated)' }}
          >
            {FAQ_ITEMS.map((item) => (
              <FAQItem key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* ── Bottom bar ── */}
        <div
          className="mt-12 pt-6 flex items-center justify-between flex-wrap gap-4 border-t"
          style={{ borderColor: 'var(--bg-elevated)' }}
        >
          <p className="text-xs" style={{ color: 'var(--text-subtle)' }}>
            © 2026 TypeFlow. Built for speed enthusiasts everywhere.
          </p>
          <div className="flex items-center gap-4 text-xs" style={{ color: 'var(--text-subtle)' }}>
            <a href="#" className="hover:text-[var(--text-muted)] transition-colors">Privacy</a>
            <a href="#" className="hover:text-[var(--text-muted)] transition-colors">Terms</a>
            <a href="#" className="hover:text-[var(--text-muted)] transition-colors">API</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
