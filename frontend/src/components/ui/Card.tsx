import React from 'react';

export default function Card({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }){
  return (
    <section className={`card card-hover p-4 ${className || ''}`}>
      {title && <h3 className="font-semibold mb-3 text-slate-800">{title}</h3>}
      {children}
    </section>
  );
}
