import React from 'react';

const StatusBadge = ({ status }) => {
  const normalized = status?.toLowerCase() || 'unknown';
  
  let colors = 'bg-gray-100 text-gray-800'; // default pending/unknown
  
  switch (normalized) {
    case 'active':
    case 'approved':
      colors = 'bg-success/10 text-success border border-success/20';
      break;
    case 'paid':
      colors = 'bg-blue-100 text-blue-800 border border-blue-200';
      break;
    case 'under_review':
      colors = 'bg-accent/10 text-accent border border-accent/20';
      break;
    case 'expired':
    case 'suspended':
    case 'rejected':
      colors = 'bg-danger/10 text-danger border border-danger/20';
      break;
    case 'pending':
      colors = 'bg-gray-100 text-gray-600 border border-gray-200';
      break;
  }

  const label = normalized.replace('_', ' ');

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${colors}`}>
      {label}
    </span>
  );
};

export default StatusBadge;
