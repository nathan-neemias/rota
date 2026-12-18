import { useEffect, useState } from 'react';
import Frame from './Frame';
import RotaApp, { TOUR } from './rota/RotaApp';

/** Full-window Rota. "Assistir tour" plays the scripted demo; "Usar" hands control back. Add ?tour to the URL to start in tour mode. */
export default function App() {
  const [tour, setTour] = useState(() => new URLSearchParams(location.search).has('tour'));
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!tour) return;
    const id = setInterval(() => setStep((s) => (s + 1) % TOUR.length), 2800);
    return () => clearInterval(id);
  }, [tour]);
  return (
    <div className="shell">
      <header>
        <b>Rota</b><span>Projeto autoral de Nathan Neemias · dados fictícios</span>
        <button onClick={() => { setTour(!tour); setStep(0); }}>{tour ? 'Usar o sistema' : 'Assistir tour'}</button>
      </header>
      <main><Frame w={1280} h={780} mode="pan"><RotaApp key={String(tour)} demo={tour ? step : null} /></Frame></main>
    </div>
  );
}
