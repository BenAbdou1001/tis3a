// first-run.tsx — three screens, then Today: Google sign-in (mock), location with
// today's prayer times, and a first plan (PlanStep mode="first").
import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { C, MONO, PrimaryBtn, OutlineBtn } from "./ui";
import type { Page } from "./ui";
import { Field, inputStyle } from "./features";
import { PRAYERS, LOCATION, NOW, fmt } from "./data";
import { PlanStep } from "./wrapup";

const FONT = "'Poppins',sans-serif";

export function FirstRunPage({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const [step, setStep] = useState(1);
  const [searching, setSearching] = useState(false);
  const [city, setCity] = useState("");

  return (
    <div className="w-full max-w-[720px] mx-auto flex flex-col gap-[24px]" style={{ fontFamily: FONT }}>
      <p className="text-[12px] tracking-[0.08em]" style={{ color: C.hint, fontFamily: MONO }}>{step} OF 3</p>

      {step === 1 && (
        <div className="flex flex-col gap-[16px] items-start">
          <div className="size-[48px] rounded-[12px] flex items-center justify-center text-[22px]" style={{ background: C.text, color: C.bg, fontFamily: "serif" }} aria-hidden>م</div>
          <h1 className="font-medium text-[28px] leading-[36px]" style={{ color: C.text }}>Plan your focus around the prayers</h1>
          <p className="text-[15px] max-w-[520px]" style={{ color: C.muted }}>Miqat splits your day at the five prayers and gives each block a focus. Sign in to start.</p>
          <PrimaryBtn onClick={() => setStep(2)}>Continue with Google</PrimaryBtn>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-[16px]">
          <h1 className="font-medium text-[28px] leading-[36px] flex items-center gap-[10px]" style={{ color: C.text }}>
            <MapPin aria-hidden className="w-[22px] h-[22px]" style={{ color: C.primaryDark }} />
            You're in {LOCATION.city.split(",")[0]}
          </h1>
          <p className="text-[14px]" style={{ color: C.muted }}>Today's prayer times · {fmt.long(NOW.date)} · {LOCATION.method}</p>
          <ul className="grid grid-cols-2 sm:grid-cols-5 gap-[8px]">
            {PRAYERS.map((p) => (
              <li key={p.name} className="rounded-[12px] px-[14px] py-[12px]" style={{ background: C.card, border: `1px solid ${C.border}` }}>
                <span className="block text-[12px]" style={{ color: C.hint }}>{p.name}</span>
                <span className="block text-[18px]" style={{ color: C.text, fontFamily: MONO }}>{p.time}</span>
              </li>
            ))}
          </ul>
          {searching && (
            <Field label="City">
              <span className="relative block">
                <Search aria-hidden className="w-[14px] h-[14px] absolute left-[14px] top-1/2 -translate-y-1/2" style={{ color: C.hint }} />
                <input type="search" style={{ ...inputStyle, paddingLeft: 40 }} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Search for a city" />
              </span>
            </Field>
          )}
          <div className="flex flex-wrap gap-[10px]">
            <PrimaryBtn onClick={() => setStep(3)}>Looks right</PrimaryBtn>
            {!searching && <OutlineBtn onClick={() => setSearching(true)}>Choose another city</OutlineBtn>}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-[16px]">
          <div>
            <h1 className="font-medium text-[28px] leading-[36px]" style={{ color: C.text }}>Plan your first week</h1>
            <p className="text-[14px] mt-[4px]" style={{ color: C.muted }}>One goal, the tasks that define done, and 9 points for your areas. Habits come later, from Today.</p>
          </div>
          <PlanStep mode="first" onDone={() => onNavigate("today")} />
        </div>
      )}
    </div>
  );
}
