import { useState } from 'react';
import { AlertOctagon, CheckCircle2, HelpCircle, PhoneCall, Search, ShieldCheck, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';

interface GuideItem {
  id: string;
  category: string;
  title: string;
  tactic: string;
  defense: string;
  checklist: string[];
}

const GUIDES: GuideItem[] = [
  {
    id: 'phishing',
    category: 'Phishing Awareness',
    title: 'Phishing & KYC Suspension',
    tactic: 'Urgent messages claiming your bank account, SIM, or KYC will be blocked today unless you click a link.',
    defense: 'Never click KYC links in SMS/email. Open your bank’s official app directly to check account status.',
    checklist: ['Inspect the sender domain, not just display name.', 'Look for lookalike characters like paypa1 or amaz0n.', 'Navigate manually to the official website.'],
  },
  {
    id: 'upi',
    category: 'UPI Scams',
    title: 'UPI Collect & Cashback Traps',
    tactic: 'Scammers send a UPI Collect request claiming you will receive cashback or a refund when you enter your UPI PIN.',
    defense: 'Entering a UPI PIN ALWAYS sends money—never receives it.',
    checklist: ['Never enter your UPI PIN to "receive" money.', 'Decline unknown Collect requests immediately.', 'Verify merchant names before approving.'],
  },
  {
    id: 'jobs',
    category: 'Fake Job Offers',
    title: 'Part-Time & Prepaid Task Jobs',
    tactic: 'Offers paying daily money for liking videos or rating hotels, followed by demands for prepaid deposits.',
    defense: 'Legitimate employers never ask candidates to pay registration, laptop, or task deposits.',
    checklist: ['Reject jobs requiring upfront security deposits.', 'Verify recruiter emails against official company domains.', 'Avoid Telegram-only "prepaid task" groups.'],
  },
  {
    id: 'investment',
    category: 'Investment Fraud',
    title: 'Guaranteed Crypto & Forex Pools',
    tactic: 'Promises of 200–300% guaranteed returns in days via private trading apps or WhatsApp groups.',
    defense: 'No legitimate investment guarantees high fixed returns with zero risk.',
    checklist: ['Check SEBI/regulator registration.', 'Be skeptical of screenshots showing instant profits.', 'Never transfer funds to personal mule accounts.'],
  },
  {
    id: 'otp',
    category: 'OTP Scams',
    title: 'OTP & Remote-Access Hijacking',
    tactic: 'Fake support agents ask for a 6-digit OTP or ask you to install AnyDesk/TeamViewer to "cancel" an order.',
    defense: 'Never share OTPs or install remote desktop apps for strangers.',
    checklist: ['Treat every OTP as a confidential key.', 'Hang up if asked to install AnyDesk or QuickSupport.', 'Call your bank via its official card-back number.'],
  },
  {
    id: 'websites',
    category: 'Fake Websites',
    title: 'Lookalike & Typosquatted Domains',
    tactic: 'Fraudulent sites using .xyz/.top TLDs, HTTP, or brand names in subdomains (e.g., paypal.com.verify.xyz).',
    defense: 'Verify the exact registrable domain before entering credentials or card details.',
    checklist: ['Check for HTTPS and exact domain spelling.', 'Avoid clicking sponsored ad links for banking logins.', 'Use ScamShield URL Scanner before visiting.'],
  },
  {
    id: 'social',
    category: 'Social Engineering',
    title: 'Digital Arrest & Authority Impersonation',
    tactic: 'Callers pretending to be Cyber Crime, CBI, or Customs claiming your Aadhaar is linked to crime and demanding video-call secrecy.',
    defense: 'Indian law enforcement never conducts "digital arrests" or demands money over video calls.',
    checklist: ['Refuse secrecy demands—verify with family or local police.', 'Never transfer money to "clear" an investigation.', 'Hang up and report to 1930.'],
  },
  {
    id: 'shopping',
    category: 'Online Shopping Scams',
    title: '95% Off Flash Sales & Fake Couriers',
    tactic: 'Unbelievably cheap luxury items or fake parcel redelivery SMS asking for Rs 25–99 card verification.',
    defense: 'If a deal is 90% below market price on an unknown site, it is almost certainly fraudulent.',
    checklist: ['Research seller reviews independently.', 'Use cash-on-delivery or protected virtual cards.', 'Ignore unexpected customs/redelivery fee links.'],
  },
];

const QUIZ = [
  {
    q: 'Someone calls claiming to be from your bank and asks you to enter your UPI PIN to receive a Rs 2,500 cashback. What should you do?',
    options: ['Enter the PIN quickly before it expires', 'Decline immediately—UPI PIN only sends money', 'Install AnyDesk so they can help'],
    answer: 1,
    explain: 'Entering a UPI PIN ALWAYS authorizes an outgoing debit, never an incoming credit.',
  },
  {
    q: 'Which URL is a classic subdomain spoofing attack?',
    options: ['https://netbanking.hdfcbank.com/login', 'https://paypal.com.verify-login.xyz/auth', 'https://www.amazon.in/orders'],
    answer: 1,
    explain: 'In paypal.com.verify-login.xyz, the real domain is verify-login.xyz—not paypal.com.',
  },
  {
    q: 'What is the official India National Cyber Crime Helpline number for immediate financial fraud reporting?',
    options: ['1930', '1000', '9999'],
    answer: 0,
    explain: 'Call 1930 immediately and file a complaint at https://cybercrime.gov.in.',
  },
];

export function AwarenessPage() {
  const [activeGuide, setActiveGuide] = useState<GuideItem | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [patternQuery, setPatternQuery] = useState('');

  const filteredGuides = GUIDES.filter((g) => {
    const q = patternQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.category.toLowerCase().includes(q) ||
      g.tactic.toLowerCase().includes(q) ||
      g.defense.toLowerCase().includes(q)
    );
  });

  const score = QUIZ.reduce((acc, item, idx) => (answers[idx] === item.answer ? acc + 1 : acc), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safety Playbook"
        title="Scam Awareness Center"
        description="Explore 8 scam categories, detailed defense checklists, interactive quizzes, and emergency reporting channels."
      />

      {/* Emergency Banner */}
      <section className="surface-card rounded-xl p-6 border-rose-500/35 bg-rose-500/5 space-y-4">
        <div className="flex items-center gap-2 text-rose-500 font-bold text-base">
          <AlertOctagon className="w-5 h-5" aria-hidden="true" />
          <span>Emergency Cybercrime Action (India &amp; Global)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1.5">
            <p className="font-bold flex items-center gap-2 text-sm">
              <PhoneCall className="w-4 h-4 text-rose-500" aria-hidden="true" />
              <span>India National Cyber Crime Helpline: 1930</span>
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Call <strong>1930</strong> immediately if money was debited fraudulently, and file an official
              complaint at <strong>https://cybercrime.gov.in</strong>.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1.5">
            <p className="font-bold flex items-center gap-2 text-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-500" aria-hidden="true" />
              <span>Immediate Account Containment</span>
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Contact your bank via its official card-back number to freeze compromised cards/UPI, and change
              reused passwords immediately.
            </p>
          </div>
        </div>
      </section>

      {/* Searchable Scam Pattern Library */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Scam Pattern Library ({filteredGuides.length})
        </h2>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <label htmlFor="pattern-search" className="sr-only">Search scam patterns</label>
          <input
            id="pattern-search"
            type="search"
            value={patternQuery}
            onChange={(e) => setPatternQuery(e.target.value)}
            placeholder="Search UPI, OTP, job, phishing..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs"
          />
        </div>
      </div>

      {/* 8 Category Guides */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredGuides.map((item) => (
          <article key={item.id} className="surface-card rounded-xl p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-500">
                {item.category}
              </span>
              <h2 className="text-sm font-bold">{item.title}</h2>
              <p className="text-xs text-[var(--text-secondary)] line-clamp-3">{item.tactic}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveGuide(item)}
              className="text-xs font-semibold text-sky-500 hover:underline text-left"
            >
              Read Guide &amp; Checklist →
            </button>
          </article>
        ))}
      </section>

      {/* Interactive Scam Quiz */}
      <section className="surface-card rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-500" aria-hidden="true" />
            <span>Scam Identification Quiz</span>
          </h2>
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[var(--bg-muted)]">
            Score: {score} / {QUIZ.length}
          </span>
        </div>

        <div className="space-y-5">
          {QUIZ.map((item, qIdx) => {
            const chosen = answers[qIdx];
            return (
              <div key={qIdx} className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3">
                <p className="text-sm font-semibold">{qIdx + 1}. {item.q}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {item.options.map((opt, oIdx) => {
                    const isSelected = chosen === oIdx;
                    const isCorrect = oIdx === item.answer;
                    let cls = 'border-[var(--border-subtle)] bg-[var(--bg-primary)]';
                    if (chosen !== undefined && isSelected) {
                      cls = isCorrect
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-rose-500 bg-rose-500/15 text-rose-500';
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        className={`p-3 rounded-lg border text-xs text-left font-medium transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {chosen !== undefined && (
                  <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                    <span>{item.explain}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Accessible Guide Modal */}
      {activeGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="surface-card rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-sky-500">{activeGuide.category}</p>
                <h3 id="guide-modal-title" className="text-lg font-extrabold mt-0.5">{activeGuide.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveGuide(null)}
                aria-label="Close guide"
                className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]"><strong>Tactic:</strong> {activeGuide.tactic}</p>
            <p className="text-xs text-emerald-500"><strong>Defense:</strong> {activeGuide.defense}</p>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider">Safety Checklist</p>
              <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
                {activeGuide.checklist.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
