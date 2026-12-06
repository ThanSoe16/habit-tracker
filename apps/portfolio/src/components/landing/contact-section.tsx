import Link from 'next/link';
import { BookOpen, Mail } from 'lucide-react';
import { siteConfig } from '@/lib/site-config';
import { ContactForm } from './contact-form';
import './contact-section.css';

export function ContactSection() {
  return (
    <section className="shell contact-section" id="contact" aria-labelledby="contact-title">
      <div className="contact-copy">
        <p className="eyebrow">CONTACT US</p>
        <h2 id="contact-title">
          A question. An idea.
          <br />
          <em>Let’s talk.</em>
        </h2>
        <p className="contact-intro">
          Need a hand with Habit Tracker, have a feature in mind, or want to work together? We’d
          love to hear from you.
        </p>
        <a className="contact-email" href={`mailto:${siteConfig.contactEmail}`}>
          <Mail size={20} /> {siteConfig.contactEmail}
        </a>
        <p className="contact-email-note">Prefer email? You can reach us directly, too.</p>
      </div>
      <div className="contact-details">
        <span className="contact-mail-icon" aria-hidden="true">
          <Mail size={28} />
        </span>
        <h3>Send us a message.</h3>
        <p>Tell us how we can help.</p>
        <ContactForm />
        <Link className="contact-guide-link" href="/guide">
          <BookOpen size={17} /> Looking for a quick answer? Read the user guide
        </Link>
      </div>
    </section>
  );
}
