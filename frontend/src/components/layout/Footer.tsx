export default function Footer(){
  return (
    <footer className="bg-slate-100 text-slate-600 text-sm">
      <div className="container py-6 flex items-center justify-between">
        <p>© {new Date().getFullYear()} SCA</p>
        <p>Made for Indian students</p>
      </div>
    </footer>
  );
}
