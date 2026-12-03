import { useRef, useState } from 'react';
import { submitEnquiry } from './api.js';
import { REQUEST_TIMEOUT_MS, SERVICE_CATEGORIES, WEBHOOK_URL } from './config.js';
import { EMPTY_FORM, toPayload, validate } from './validation.js';

function Field({ id, label, required, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && (
        <p className="error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function EnquiryForm() {
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState({ phase: 'idle' }); // idle | submitting | success | duplicate | failed
  const inFlight = useRef(false);

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    if (inFlight.current) return; // block accidental repeated submissions

    const found = validate(values, SERVICE_CATEGORIES);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Spam bots fill hidden fields; pretend success without sending.
    if (honeypot) {
      setState({ phase: 'success', leadId: null });
      return;
    }

    inFlight.current = true;
    setState({ phase: 'submitting' });
    const result = await submitEnquiry(toPayload(values), {
      url: WEBHOOK_URL,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
    inFlight.current = false;

    if (result.status === 'success') {
      setState({ phase: 'success', leadId: result.leadId });
      setValues(EMPTY_FORM);
    } else if (result.status === 'duplicate') {
      setState({ phase: 'duplicate', leadId: result.leadId });
    } else if (result.status === 'invalid') {
      setState({ phase: 'failed', message: result.errors.join('. ') });
    } else {
      setState({ phase: 'failed', message: result.message });
    }
  }

  if (state.phase === 'success' || state.phase === 'duplicate') {
    return (
      <section className="card status ok" role="status">
        <h2>{state.phase === 'success' ? 'Thank you!' : 'Already received'}</h2>
        <p>
          {state.phase === 'success'
            ? 'Your enquiry has been received. A confirmation email is on its way.'
            : 'We already have this enquiry on record, so no new one was created.'}
        </p>
        {state.leadId && (
          <p>
            Reference ID: <strong>{state.leadId}</strong>
          </p>
        )}
        <button type="button" onClick={() => setState({ phase: 'idle' })}>
          Send another enquiry
        </button>
      </section>
    );
  }

  const busy = state.phase === 'submitting';

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      {state.phase === 'failed' && (
        <p className="banner" role="alert">
          {state.message}
        </p>
      )}

      <Field id="name" label="Full name" required error={errors.name}>
        <input id="name" value={values.name} onChange={set('name')} autoComplete="name"
          aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />
      </Field>

      <Field id="email" label="Email address" required error={errors.email}>
        <input id="email" type="email" value={values.email} onChange={set('email')} autoComplete="email"
          aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined} />
      </Field>

      <div className="row">
        <Field id="phone" label="Phone number" error={errors.phone}>
          <input id="phone" type="tel" value={values.phone} onChange={set('phone')} autoComplete="tel"
            placeholder="+919876543210" aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? 'phone-error' : undefined} />
        </Field>
        <Field id="company" label="Company name">
          <input id="company" value={values.company} onChange={set('company')} autoComplete="organization" />
        </Field>
      </div>

      <Field id="service" label="Service category" required error={errors.service}>
        <select id="service" value={values.service} onChange={set('service')}
          aria-invalid={!!errors.service} aria-describedby={errors.service ? 'service-error' : undefined}>
          <option value="">Select a service</option>
          {SERVICE_CATEGORIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </Field>

      <Field id="message" label="Enquiry message" required error={errors.message}>
        <textarea id="message" rows="5" value={values.message} onChange={set('message')}
          aria-invalid={!!errors.message} aria-describedby={errors.message ? 'message-error' : undefined} />
      </Field>

      {/* Honeypot: hidden from people, filled by bots. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" tabIndex={-1} autoComplete="off" value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <button type="submit" disabled={busy}>
        {busy ? 'Sending...' : 'Send enquiry'}
      </button>
    </form>
  );
}
