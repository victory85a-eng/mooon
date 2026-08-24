import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';

interface Star {
  left: number;
  top: number;
  size: number;
  color: string;
  delay: number;
  dur: number;
}

/** Живой фон: мерцающие звёзды, «Млечный Путь», зарево горизонта, метеоры */
export function Starfield() {
  const stars = useMemo<Star[]>(
    () =>
      Array.from({ length: 150 }, () => {
        const roll = Math.random();
        return {
          left: Math.random() * 100,
          top: Math.random() * 100,
          size: 0.6 + Math.random() * 1.9,
          color: roll < 0.12 ? '#F2D489' : roll < 0.3 ? '#9AD4EE' : '#EAF2FB',
          delay: Math.random() * 6,
          dur: 3 + Math.random() * 6,
        };
      }),
    []
  );

  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden>
      {/* глубина неба */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 75% -10%, #123055 0%, #0a1c38 42%, #050d1b 100%)',
        }}
      />
      {/* диагональная полоса Млечного Пути */}
      <div
        className="absolute -inset-[20%] opacity-[0.16]"
        style={{
          background:
            'linear-gradient(115deg, transparent 30%, #27456b 44%, #3d608c 50%, #27456b 56%, transparent 70%)',
          filter: 'blur(46px)',
          transform: 'rotate(-8deg)',
        }}
      />
      {/* тёплое зарево у горизонта */}
      <div
        className="absolute inset-x-0 bottom-0 h-[38vh]"
        style={{
          background:
            'linear-gradient(180deg, transparent, rgba(226, 180, 105, 0.07) 62%, rgba(226, 160, 90, 0.14))',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[16vh]"
        style={{ background: 'linear-gradient(180deg, transparent, rgba(11, 27, 51, 0.9))' }}
      />
      {stars.map((s, i) => (
        <span
          key={i}
          className="star"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            background: s.color,
            boxShadow: s.size > 1.8 ? `0 0 ${s.size * 3}px ${s.color}66` : undefined,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}
      <span className="shooting" style={{ top: '16%', right: '-8%', animationDelay: '3s' }} />
      <span className="shooting" style={{ top: '52%', right: '-12%', animationDelay: '10.5s' }} />
    </div>
  );
}

/** Плавное появление секции при прокрутке */
export function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${on ? 'revealed' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/** Декоративные уголки-скобки для главной панели радара */
export function Corners({ className = '' }: { className?: string }) {
  const base = 'pointer-events-none absolute w-5 h-5 border-moon-400/50';
  return (
    <div className={`absolute inset-0 ${className}`} aria-hidden>
      <span className={`${base} left-2 top-2 border-l-2 border-t-2 rounded-tl`} />
      <span className={`${base} right-2 top-2 border-r-2 border-t-2 rounded-tr`} />
      <span className={`${base} left-2 bottom-2 border-l-2 border-b-2 rounded-bl`} />
      <span className={`${base} right-2 bottom-2 border-r-2 border-b-2 rounded-br`} />
    </div>
  );
}
