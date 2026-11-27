import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface FooterNewsletterProps {
  eyebrow?: string;
  title?: string;
  description?: string;
}

export const FooterNewsletter: React.FC<FooterNewsletterProps> = ({
  eyebrow = 'Private Luxury Arrivals',
  title = 'Join the Moose Mailing List',
  description = 'Receive early invitations for limited-edition vanity cases and seasonal studio releases.',
}) => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || normalized.length > 160) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    // Deterministic alphanumeric ID prevents duplicate rows while matching isValidId()
    const safeId =
      'sub_' +
      normalized
        .replace(/[^a-z0-9]/g, '_')
        .slice(0, 110);

    try {
      await setDoc(doc(db, 'subscribers', safeId), {
        email: normalized,
        source: 'footer_newsletter',
        createdAt: serverTimestamp(),
      });
      setSubscribedEmail(normalized);
      setEmail('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        // Doc already exists (since update is forbidden in rules)
        setSubscribedEmail(normalized);
        setEmail('');
      } else {
        setErrorMsg('Could not save your subscription right now. Please try again.');
        handleFirestoreError(err, OperationType.CREATE, `subscribers/${safeId}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md w-full space-y-3">
      <div>
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6E6A63]">
          {eyebrow}
        </p>
        <h3 className="font-display text-2xl font-semibold text-[#181715] mt-0.5">
          {title}
        </h3>
        <p className="text-xs text-[#6E6A63] mt-1 leading-relaxed">
          {description}
        </p>
      </div>

      {subscribedEmail ? (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl text-xs text-[#181715]">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span>
            Welcome to Moose. <strong>{subscribedEmail}</strong> is registered for luxury arrivals.
          </span>
        </div>
      ) : (
        <form onSubmit={handleSubscribe} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              aria-label="Email address for luxury arrivals newsletter"
              className="flex-1 px-4 py-2.5 text-xs bg-[#FAF9F6] border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#181715] text-white text-xs font-medium rounded-full hover:bg-[#D95D41] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <span>{submitting ? 'Joining...' : 'Subscribe'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {errorMsg && <p className="text-xs text-[#B91C1C]">{errorMsg}</p>}
        </form>
      )}
    </div>
  );
};
