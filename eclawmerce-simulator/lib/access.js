// Who may see what. Server-only (reads ADMIN_EMAIL).
// Admins (ADMIN_EMAIL, anyone in EXTRA_ADMIN_EMAILS, or "local" in development without login) see every assessment, including
// Convene intakes. Everyone who signed up sees only the assessments they saved themselves.
import { cleanEnv } from './password';

// EXTRA_ADMIN_EMAILS: more admins (comma-separated). They sign up with their own password first;
// listing their email here then gives that account full admin access. Remove it to take access away.
export const extraAdmins = () => cleanEnv(process.env.EXTRA_ADMIN_EMAILS).toLowerCase().split(/[\s,;]+/).filter(Boolean);

export const isAdmin = (user) => !!user && (user === 'local' || user === cleanEnv(process.env.ADMIN_EMAIL).toLowerCase() || extraAdmins().includes(user));

export const canAccess = (user, a) => !!user && !!a && (isAdmin(user) || a.createdBy === user);

// Self-service signup is on unless SIGNUP_ENABLED is set to false/0/no/off.
export const signupOpen = () => !/^(false|0|no|off)$/i.test(cleanEnv(process.env.SIGNUP_ENABLED));

export const normEmail = (v) => String(v || '').trim().toLowerCase().slice(0, 200);
export const emailLooksValid = (e) => e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const PASSWORD_MIN = 8;
