import dayjs from 'dayjs';

export function fmtDate(value) {
  return value ? dayjs(value).format('YYYY-MM-DD') : '—';
}

export function fmtDateTime(value) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '—';
}

export function money(value) {
  if (value === null || value === undefined || value === '') return '—';
  return `RM ${Number(value).toFixed(2)}`;
}

// users.login_type : 1 = email , 2 = phone , 3 = google
export const LOGIN_TYPES = { 1: 'email', 2: 'phone', 3: 'google' };

export const SPECIES = ['dog', 'cat', 'rabbit', 'hamster', 'other'];
