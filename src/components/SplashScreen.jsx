import { useEffect, useState } from 'react';

// Layar pembuka saat aplikasi dimuat pertama kali.
export default function SplashScreen() {
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), 3000);
    const t2 = setTimeout(() => setDone(true), 3550);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  if (done) return null;

  return (
    <div
      className={`fixed inset-0 z-[300] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#075985] via-[#0284c7] to-[#0ea5e9] px-6 text-center transition-opacity duration-500 ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      {/* Ornamen latar */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-amber-200/15 blur-3xl" />

      <div className="relative flex flex-col items-center">
        <div className="splash-logo flex h-32 w-32 items-center justify-center rounded-[30%] bg-white p-3 shadow-[0_24px_60px_-18px_rgba(2,44,74,0.8)]">
          <img src="/logo-tk.png" alt="Logo TK Kober Yaspimiyah" className="h-full w-full object-contain" />
        </div>

        <p className="mt-7 text-[11px] font-bold uppercase tracking-[0.3em] text-sky-200">TK Kober Yaspimiyah</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Smart Attendance</h1>

        <div className="mt-7 h-1.5 w-44 overflow-hidden rounded-full bg-white/20">
          <div className="splash-bar h-full rounded-full bg-gradient-to-r from-sky-200 via-white to-amber-300" />
        </div>
      </div>

      <div className="absolute bottom-10 flex flex-col items-center">
        <p className="text-xs font-semibold tracking-wide text-sky-100">
          Powered by <span className="font-extrabold text-white">Ilyas Project</span>
        </p>
        <p className="mt-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.42em] text-amber-300">
          <span className="h-px w-5 bg-amber-300/60" />
          Agency
          <span className="h-px w-5 bg-amber-300/60" />
        </p>
      </div>
    </div>
  );
}
