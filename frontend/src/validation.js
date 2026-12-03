// Mirrors the server-side rules in the n8n "Validate and Normalize" node.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,17}$/;

export const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  service: '',
  message: '',
};

export function validate(values, categories) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const service = values.service.trim();
  const message = values.message.trim();

  if (!name) errors.name = 'Full name is required';
  if (!email) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address';
  if (phone && !PHONE_RE.test(phone)) errors.phone = 'Enter a valid phone number, e.g. +919876543210';
  if (!service) errors.service = 'Select a service';
  else if (!categories.includes(service)) errors.service = 'Select a valid service';
  if (!message) errors.message = 'Enquiry message is required';
  return errors;
}

export function toPayload(values) {
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    company: values.company.trim(),
    service: values.service.trim(),
    message: values.message.trim(),
    source: 'Website',
  };
}
