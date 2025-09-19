import React, { useState } from 'react';

export default function Expandable({ title, children }: { title: string; children: React.ReactNode }){
  const [open, setOpen] = useState(false);
  return (
    <div className="border rounded-md">
      <button className="w-full text-left p-3 font-medium bg-slate-50" onClick={()=>setOpen(o=>!o)}>
        {title}
      </button>
      {open && <div className="p-3">{children}</div>}
    </div>
  );
}
