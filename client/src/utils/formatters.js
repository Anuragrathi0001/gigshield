// src/utils/formatters.js — Display formatting utilities

/**
 * formatCurrency — Formats a number as Indian Rupees.
 * @param {number} amount
 * @returns {string} e.g., "₹500"
 */
export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

/**
 * formatDate — Formats a date string to readable Indian format.
 * @param {string | Date} date
 * @returns {string} e.g., "30 Mar 2026"
 */
export const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * formatTriggerType — Converts trigger enum to readable label.
 * @param {string} type
 * @returns {string}
 */
export const formatTriggerType = (type = '') =>
  type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
