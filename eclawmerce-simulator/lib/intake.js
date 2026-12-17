// Clean a public Convene intake (untrusted).
import { normalizeInput } from './engine';

export const EMAIL = /^[^\s@<>()",;:]{1,64}@[^\s@<>()",;:]{1,190}\.[a-z]{2,}$/i;

export function cleanIntake(body = {}) {
  const contact = {
    name: String(body.contact?.name || '').trim().slice(0, 120),
    email: String(body.contact?.email || '').trim().slice(0, 200),
    phone: String(body.contact?.phone || '').trim().slice(0, 40),
  };
  const errors = [];
  if (!contact.name) errors.push('your name');
  if (!EMAIL.test(contact.email)) errors.push('a valid work email');
  if (!String(body.inputs?.name || '').trim()) errors.push('the business name');
  if (body.member !== true) errors.push('confirmation that you are a Convene member');
  if (body.consent !== true) errors.push('agreement to the data terms');
  return { contact, inputs: normalizeInput({ ...body.inputs, apps: {}, vol: {} }), errors };
}
