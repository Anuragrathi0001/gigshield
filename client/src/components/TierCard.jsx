import React from 'react';

const TierCard = ({ tier, selected, onSelect, features }) => {
  return (
    <div 
      onClick={onSelect}
      className={`relative p-5 rounded-2xl border-2 transition-all cursor-pointer overflow-hidden ${
        selected ? 'border-accent bg-accent/5 scale-[1.02] shadow-xl' : 'border-gray-200 bg-white hover:border-accent/50 hover:shadow-md hover:-translate-y-1'
      }`}
    >
      {selected && (
        <div className="absolute top-0 right-0 bg-accent text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
          Selected
        </div>
      )}
      
      {tier.id === 'standard' && !selected && (
        <div className="absolute top-0 right-0 bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-bl-lg">
          Recommended
        </div>
      )}

      <h3 className="text-lg font-bold text-primary capitalize mb-1">{tier.id}</h3>
      <div className="flex items-baseline gap-1 mb-4">
        <span className="text-3xl font-extrabold text-gray-900">₹{tier.premium}</span>
        <span className="text-sm font-medium text-gray-500">/ week</span>
      </div>

      <div className="bg-green-50 rounded-lg p-3 mb-4 flex items-center justify-between border border-green-100">
        <span className="text-xs font-bold text-green-700 uppercase">Benefit Cap</span>
        <span className="text-sm font-extrabold text-green-800">₹{tier.benefitCap}</span>
      </div>

      <ul className="space-y-2 text-sm text-gray-600">
        {features.map((opt, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="text-accent mt-0.5">✔</span>
            <span className={opt.active ? 'font-medium' : 'opacity-70'}>{opt.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TierCard;
