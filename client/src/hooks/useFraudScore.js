// src/hooks/useFraudScore.js — Fraud score display hook

/**
 * useFraudScore — Returns a risk label and color class based on a numeric fraud score.
 * Used in admin fraud queue and worker profile views.
 *
 * @param {number} score - 0 to 1
 * @returns {{ label: string, color: string }}
 */
const useFraudScore = (score = 0) => {
  if (score <= 0.33) return { label: 'LOW',    color: 'badge-green'  };
  if (score <= 0.66) return { label: 'MEDIUM', color: 'badge-yellow' };
  return               { label: 'HIGH',   color: 'badge-red'    };
};

export default useFraudScore;
