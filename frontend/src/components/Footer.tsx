import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
              <Shield className="w-4 h-4 text-sky-500" aria-hidden="true" />
              <span>ScamShield AI</span>
            </div>
            <p className="text-xs leading-relaxed">
              Detect. Understand. Stay Protected. Explainable multi-layer scam detection and digital safety guidance.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-[var(--text-primary)]">Platform</p>
            <ul className="space-y-1.5">
              <li><Link to="/scanner" className="hover:text-sky-500">AI Scam Scanner</Link></li>
              <li><Link to="/threat-intelligence" className="hover:text-sky-500">Threat Intelligence</Link></li>
              <li><Link to="/reports" className="hover:text-sky-500">Security Reports</Link></li>
            </ul>
          </div>
          <div className="space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-[var(--text-primary)]">Company &amp; Legal</p>
            <ul className="space-y-1.5">
              <li><Link to="/learn" className="hover:text-sky-500">Scam Awareness Center</Link></li>
              <li><Link to="/about" className="hover:text-sky-500">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-sky-500">Contact Us</Link></li>
              <li><Link to="/privacy" className="hover:text-sky-500">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-sky-500">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
          <div className="space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-[var(--text-primary)]">Emergency Reporting (India)</p>
            <p>National Cyber Crime Helpline: <strong className="text-[var(--text-primary)]">1930</strong></p>
            <p>Portal: <span className="font-mono">https://cybercrime.gov.in</span></p>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-tertiary)]">
          <span>© {new Date().getFullYear()} ScamShield AI. Built with OWASP-aligned security controls.</span>
          <span>Heuristic risk scores are decision-support indicators, not calibrated probabilities.</span>
        </div>
      </div>
    </footer>
  );
}
