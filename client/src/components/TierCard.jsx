import React from 'react';

const TierCard = ({ tier, selected, onSelect, features }) => {
  return (
    <div 
      onClick={onSelect}
      className={`relative p-6 rounded-2xl border-2 transition-all cursor-pointer overflow-hidden shadow-sm active:scale-95 ${
        selected ? 'border-accent bg-accent/5 scale-[1.02] shadow-xl' : 'border-border bg-card hover:border-accent/40 hover:shadow-lg hover:-translate-y-1'
      }`}
    >
      {selected && (
        <div className="absolute top-0 right-0 bg-accent text-accent-foreground text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-bl-lg shadow-sm">
          Selected
        </div>
      )}
      
      {tier.id === 'standard' && !selected && (
        <div className="absolute top-0 right-0 bg-secondary/20 text-secondary-foreground text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-bl-lg">
          Best Value
        </div>
      )}

      <h3 className="text-sm font-black text-muted-foreground uppercase tracking-widest mb-1">{tier.id}</h3>
      <div className="flex items-baseline gap-1 mb-5">
        <span className="text-4xl font-black text-foreground">₹{tier.premium}</span>
        <span className="text-xs font-bold text-muted-foreground opacity-80">/ weekly</span>
      </div>

      <div className="bg-secondary/10 rounded-xl p-4 mb-6 flex items-center justify-between border border-secondary/20">
        <span className="text-[10px] font-black text-secondary-foreground/70 uppercase tracking-tighter">Benefit Cap</span>
        <span className="text-lg font-black text-secondary-foreground leading-none">₹{tier.benefitCap}</span>
      </div>

      <ul className="space-y-3">
        {features.map((opt, i) => (
          <li key={i} className="flex items-start gap-3 text-sm">
            <span className={`flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${opt.active ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground opacity-50'}`}>
              {opt.active ? '✔' : '✕'}
            </span>
            <span className={`text-foreground/90 ${opt.active ? 'font-bold' : 'font-medium opacity-40 italic'}`}>{opt.text}</span>
          </li>
        ))}
      </ul>
    </div>

  );
};

export default TierCard;
