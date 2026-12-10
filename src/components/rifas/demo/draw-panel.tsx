"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildDrawRecord,
  formatTicket,
  pickWinner,
  runWaterDraw,
  waterBatchSize,
  type DrawRecord,
} from "@/lib/rifas-demo";
import styles from "./rifas-demo.module.css";

export type DrawOutcome = {
  record: DrawRecord;
  discarded: number[];
};

type Props = {
  participants: number[];
  onOutcome: (outcome: DrawOutcome) => void;
};

const WHEEL_SIZE = 200;
const WHEEL_COLORS = ["#1d4ed8", "#dbe7ff"];

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Panel de sorteo de la demostración (ruleta y «al agua»).
 *
 * El ganador se determina SIEMPRE antes de animar, con aleatoriedad
 * criptográfica sobre la lista completa de participantes; la animación solo
 * presenta ese resultado. No hay ninguna opción para elegir ni alterar el
 * ganador. Se carga de forma diferida: no pesa en la carga inicial de la demo.
 */
export default function DrawPanel({ participants, onOutcome }: Props) {
  const [mode, setMode] = useState<"ruleta" | "al-agua">("ruleta");
  const [busy, setBusy] = useState(false);
  const [angle, setAngle] = useState(0);
  const [winner, setWinner] = useState<number | null>(null);
  const [out, setOut] = useState<Set<number>>(new Set());
  const [log, setLog] = useState<number[]>([]);
  const [status, setStatus] = useState("");
  const timers = useRef<number[]>([]);

  const sorted = useMemo(() => [...participants].sort((a, b) => a - b), [participants]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, []);

  function reset() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setWinner(null);
    setOut(new Set());
    setLog([]);
    setStatus("");
  }

  async function finish(finalWinner: number, discarded: number[]) {
    const record = await buildDrawRecord({
      mode,
      executedAt: new Date().toISOString(),
      participants: sorted,
      winner: finalWinner,
      discarded,
    });
    setWinner(finalWinner);
    setStatus(`Resultado de la demostración: número ${formatTicket(finalWinner)}.`);
    setBusy(false);
    onOutcome({ record, discarded });
  }

  function spinWheel() {
    const { index, number } = pickWinner(sorted);
    if (prefersReducedMotion()) {
      void finish(number, []);
      return;
    }
    const segment = 360 / sorted.length;
    const center = (index + 0.5) * segment;
    const base = Math.ceil(angle / 360) * 360 + 360 * 5;
    setAngle(base + (360 - center));
    setStatus("Girando…");
    timers.current.push(window.setTimeout(() => void finish(number, []), 4800));
  }

  function runWater() {
    const run = runWaterDraw(sorted);
    if (prefersReducedMotion()) {
      setOut(new Set(run.discarded));
      setLog(run.discarded);
      void finish(run.winner, run.discarded);
      return;
    }
    setStatus("Descartando números…");
    let cursor = 0;
    const step = () => {
      const remaining = run.discarded.length - cursor;
      if (remaining <= 0) {
        void finish(run.winner, run.discarded);
        return;
      }
      const batch = run.discarded.slice(cursor, cursor + waterBatchSize(remaining + 1));
      cursor += batch.length;
      setOut((current) => new Set([...current, ...batch]));
      setLog((current) => [...current, ...batch]);
      const delay = remaining < 8 ? 650 : 140;
      timers.current.push(window.setTimeout(step, delay));
    };
    timers.current.push(window.setTimeout(step, 300));
  }

  function start() {
    if (busy || sorted.length < 2) return;
    reset();
    setBusy(true);
    if (mode === "ruleta") spinWheel();
    else runWater();
  }

  const labelled = sorted.length <= 24;
  const radius = WHEEL_SIZE / 2 - 8;
  const center = WHEEL_SIZE / 2;
  const step = (Math.PI * 2) / Math.max(sorted.length, 1);

  return (
    <div className={styles.card}>
      <h2>Sorteo de demostración</h2>
      <p className={styles.small} style={{ marginTop: 0 }}>
        Participan los {sorted.length} números vendidos de la campaña ficticia. El resultado se calcula con
        aleatoriedad criptográfica antes de animarse y no puede elegirse ni alterarse.
      </p>
      <div className={styles.modeSwitch} role="group" aria-label="Modalidad de sorteo">
        <button type="button" aria-pressed={mode === "ruleta"} disabled={busy} onClick={() => { reset(); setMode("ruleta"); }}>
          Ruleta digital
        </button>
        <button type="button" aria-pressed={mode === "al-agua"} disabled={busy} onClick={() => { reset(); setMode("al-agua"); }}>
          Sorteo al agua
        </button>
      </div>

      {mode === "ruleta" ? (
        <div className={styles.wheelStage}>
          <span className={styles.pointer} aria-hidden="true" />
          <svg
            className={styles.wheel}
            viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
            style={{ transform: `rotate(${angle}deg)` }}
            role="img"
            aria-label={`Ruleta con ${sorted.length} números participantes de la campaña ficticia`}
          >
            <circle cx={center} cy={center} r={radius + 5} fill="#0b1f44" />
            {sorted.map((n, i) => {
              const a0 = i * step - Math.PI / 2;
              const a1 = (i + 1) * step - Math.PI / 2;
              const mid = (a0 + a1) / 2;
              const p = (a: number, r: number) =>
                `${(center + r * Math.cos(a)).toFixed(2)} ${(center + r * Math.sin(a)).toFixed(2)}`;
              return (
                <g key={n}>
                  <path
                    d={`M${center} ${center} L${p(a0, radius)} A${radius} ${radius} 0 0 1 ${p(a1, radius)} Z`}
                    fill={WHEEL_COLORS[i % 2]}
                    stroke="#fff"
                    strokeWidth={sorted.length > 40 ? 0.4 : 1}
                  />
                  {labelled ? (
                    <text
                      x={(center + radius * 0.72 * Math.cos(mid)).toFixed(2)}
                      y={(center + radius * 0.72 * Math.sin(mid)).toFixed(2)}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="9"
                      fontWeight="700"
                      fill={i % 2 === 0 ? "#fff" : "#1838a8"}
                      transform={`rotate(${((mid * 180) / Math.PI + 90).toFixed(1)} ${(center + radius * 0.72 * Math.cos(mid)).toFixed(2)} ${(center + radius * 0.72 * Math.sin(mid)).toFixed(2)})`}
                    >
                      {formatTicket(n)}
                    </text>
                  ) : null}
                </g>
              );
            })}
            <circle cx={center} cy={center} r="12" fill="#fff" stroke="#0b1f44" strokeWidth="3" />
          </svg>
        </div>
      ) : (
        <>
          <div className={styles.waterGrid} aria-label="Números participantes">
            {sorted.map((n) => (
              <span
                key={n}
                className={`${styles.waterCell} ${out.has(n) ? styles.waterOut : ""} ${winner === n ? styles.waterWin : ""}`}
              >
                {formatTicket(n)}
              </span>
            ))}
          </div>
          <p className={styles.small} style={{ marginBottom: 0 }}>
            Descartados: {log.length} de {Math.max(sorted.length - 1, 0)}
          </p>
          {log.length ? (
            <p className={styles.history} aria-label="Historial de números descartados">
              {log.map(formatTicket).join(" · ")}
            </p>
          ) : null}
        </>
      )}

      <div className={styles.btnRow} style={{ marginTop: 16 }}>
        <button type="button" className="design-button" onClick={start} disabled={busy || sorted.length < 2}>
          {busy ? "Sorteando…" : winner ? "Repetir demostración" : "Iniciar sorteo de demostración"}
        </button>
      </div>
      <div
        className={status ? styles.winnerBox : styles.small}
        role="status"
        aria-live="polite"
      >
        {status}
        {winner ? <b>{formatTicket(winner)}</b> : null}
      </div>
    </div>
  );
}
