"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shirt, Ruler, CheckCircle, ArrowRight, ArrowLeft, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SITE } from "@/lib/site-info";
import { MEDUSA_BACKEND_URL, MEDUSA_PUBLISHABLE_KEY } from "@/lib/medusa-config";
import { measurementsFor } from "@/lib/size-chart";

/**
 * "Customize Your Own Saree": the customer picks a shirt or kurta, its
 * material, collar and sleeve (shirt) or lining (kurta), a size (measurements pre-filled from the size
 * chart, editable), adds notes and sends the request. Requests are saved in
 * Medusa (admin → Customization requests). After sending, the customer sees
 * the address to courier their saree to, with a request number for the parcel.
 *
 * The choices must match src/lib/customization.ts in the backend.
 */
type Garment = "shirt" | "kurta";
type SizeChoice = "M" | "L";

const GARMENTS: { id: Garment; label: string; text: string }[] = [
  { id: "shirt", label: "Shirt", text: "A shirt made from your saree" },
  { id: "kurta", label: "Kurta", text: "A kurta made from your saree" },
];
const MATERIALS = ["Cotton", "Silk", "Other material"] as const;
// Shirt: collar + sleeve. Kurta: collar + lining (no sleeve choice).
const COLLARS: Record<Garment, readonly string[]> = {
  shirt: ["Mandarin collar", "Open notch collar"],
  kurta: ["V-slit collar", "Mandarin collar"],
};
const SLEEVES = ["Full sleeve", "Half sleeve"] as const;
const LININGS = ["With lining", "Without lining"] as const;
const SIZES: SizeChoice[] = ["M", "L"];
const MEASUREMENTS = ["Chest", "Shoulder", "Length"] as const;

const steps = [
  { id: 1, label: "Garment", icon: Shirt },
  { id: 2, label: "Measurements", icon: Ruler },
  { id: 3, label: "Review & Submit", icon: CheckCircle },
];

const garmentName = (g: Garment | null) => (g === "kurta" ? "Kurta" : "Shirt");
const lengthLabel = (g: Garment | null, m: string) => (m === "Length" ? `${garmentName(g)} length` : m);

/** One row of choice buttons, e.g. Cotton / Silk / Other material */
function Choices<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: readonly T[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-xs tracking-widest uppercase text-brown/60 mb-3">{title}</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            className={`text-left px-5 py-4 border text-sm transition-all ${
              value === o ? "border-brown bg-beige/40 text-brown" : "border-beige text-brown/70 hover:border-warm-beige"
            }`}
          >
            <span className="flex items-center justify-between gap-2">
              {o}
              {value === o && <CheckCircle size={14} className="text-brown shrink-0" strokeWidth={2} />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CustomizationPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [garment, setGarment] = useState<Garment | null>(null);
  const [material, setMaterial] = useState<(typeof MATERIALS)[number] | null>(null);
  const [materialOther, setMaterialOther] = useState("");
  const [collar, setCollar] = useState<string | null>(null);
  const [sleeve, setSleeve] = useState<(typeof SLEEVES)[number] | null>(null);
  const [lining, setLining] = useState<(typeof LININGS)[number] | null>(null);
  const [size, setSize] = useState<SizeChoice | null>(null);
  const [measurements, setMeasurements] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // Request number to write on the parcel, e.g. "K7Q2ZD" (null = not sent yet)
  const [requestNumber, setRequestNumber] = useState<string | null>(null);

  // Switching shirt ↔ kurta keeps the material but drops a collar the other garment doesn't offer
  const chooseGarment = (g: Garment) => {
    setGarment(g);
    setCollar((c) => (c && COLLARS[g].includes(c) ? c : null));
  };

  const chooseSize = (s: SizeChoice) => {
    setSize(s);
    // Pre-filled from the size chart; the customer can still change any value
    setMeasurements(Object.fromEntries(Object.entries(measurementsFor(s)).map(([k, v]) => [k, String(v)])));
  };

  // What's still missing on each step (null = ready to continue)
  const stepProblem = (step: number): string | null => {
    if (step === 1) {
      if (!garment) return "Choose a shirt or a kurta.";
      if (!material) return "Choose a material.";
      if (material === "Other material" && !materialOther.trim()) return "Tell us which material.";
      if (!collar || !COLLARS[garment].includes(collar)) return "Choose a collar.";
      if (garment === "shirt" && !sleeve) return "Choose full or half sleeve.";
      if (garment === "kurta" && !lining) return "Choose with or without lining.";
    }
    if (step === 2) {
      if (!size) return "Choose your size.";
      for (const m of MEASUREMENTS) {
        const v = Number(measurements[m]);
        if (!(v > 0 && v <= 100)) return `Check the ${lengthLabel(garment, m).toLowerCase()} measurement.`;
      }
    }
    if (step === 3) {
      if (name.trim().length < 2) return "Enter your name.";
      if (phone.replace(/\D/g, "").length < 10) return "Enter your phone / WhatsApp number.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return "Enter a valid email address.";
    }
    return null;
  };

  const next = () => {
    const problem = stepProblem(currentStep);
    setError(problem);
    if (!problem) setCurrentStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    const problem = [1, 2, 3].map(stepProblem).find(Boolean) ?? null;
    setError(problem);
    if (problem) return;
    setSending(true);
    try {
      const res = await fetch(`${MEDUSA_BACKEND_URL}/store/customization-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-publishable-api-key": MEDUSA_PUBLISHABLE_KEY },
        body: JSON.stringify({
          garment,
          material,
          material_other: material === "Other material" ? materialOther.trim() : undefined,
          collar,
          sleeve: garment === "shirt" ? sleeve : undefined,
          lining: garment === "kurta" ? lining : undefined,
          size,
          measurements: Object.fromEntries(MEASUREMENTS.map((m) => [m, Number(measurements[m])])),
          notes: notes.trim() || undefined,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Could not send your request. Please try again.");
      setRequestNumber(String(data.id ?? "").slice(-6).toUpperCase());
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your request. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const startOver = () => {
    setRequestNumber(null);
    setCurrentStep(1);
    setGarment(null);
    setMaterial(null);
    setMaterialOther("");
    setCollar(null);
    setSleeve(null);
    setLining(null);
    setSize(null);
    setMeasurements({});
    setNotes("");
    setError(null);
  };

  if (requestNumber !== null) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center pt-28 pb-20">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center max-w-lg px-6">
          <div className="w-16 h-16 border-2 border-brown flex items-center justify-center mx-auto mb-8">
            <CheckCircle size={28} className="text-brown" strokeWidth={1.5} />
          </div>
          <h2 className="font-serif text-3xl text-brown mb-4">Request Received</h2>
          <p className="text-sm text-brown/60 leading-relaxed mb-8">
            Thank you! Our team will review your request and get back to you on WhatsApp or email within 24–48 hours to
            confirm the details, price and timeline.
          </p>

          {/* Where to send the saree */}
          <div className="text-left border border-brown/30 bg-beige/30 p-6 mb-8">
            <p className="flex items-center gap-2 text-xs tracking-widest uppercase text-brown/60 mb-4">
              <MapPin size={14} strokeWidth={1.5} />
              Courier your saree to
            </p>
            <p className="font-serif text-xl text-brown mb-1">{SITE.name}</p>
            <p className="text-sm text-brown/80 leading-relaxed">{SITE.address}</p>
            <p className="text-sm text-brown/80 mt-1">Phone: {SITE.phoneDisplay}</p>
            {requestNumber && (
              <div className="mt-5 pt-4 border-t border-brown/15">
                <p className="text-xs text-brown/60 mb-1">Please write this request number and your name on the parcel:</p>
                <p className="font-sans text-xl font-medium tracking-[0.2em] text-brown">BR-{requestNumber}</p>
              </div>
            )}
          </div>
          <p className="text-xs text-brown/50 mb-8">
            Questions about sending your saree? Message us on{" "}
            <a href={`https://wa.me/${SITE.whatsappNumber}`} className="underline hover:text-brown">
              WhatsApp
            </a>
            .
          </p>
          <button
            onClick={startOver}
            className="text-xs tracking-widest uppercase text-brown/50 hover:text-brown transition-colors underline"
          >
            Submit Another Request
          </button>
        </motion.div>
      </div>
    );
  }

  const stepMotion = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
    transition: { duration: 0.4 },
  };

  return (
    <div className="min-h-screen bg-cream pt-20">
      {/* Header */}
      <div className="max-w-5xl mx-auto px-6 lg:px-12 pt-12 pb-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <p className="section-subtitle">Made from Your Saree</p>
          <h1 className="font-serif text-4xl md:text-5xl text-brown mb-2">Customize Your Own Saree</h1>
          <p className="text-sm text-brown/50 max-w-xl">
            Turn your saree into a shirt or kurta, made to your size. It takes three quick steps.
          </p>
        </motion.div>
      </div>

      {/* Step Progress */}
      <div className="max-w-5xl mx-auto px-6 lg:px-12 mb-12">
        <div className="flex items-center gap-0 max-w-xl">
          {steps.map((step, i) => (
            <React.Fragment key={step.id}>
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`w-8 h-8 border flex items-center justify-center transition-all ${
                    currentStep > step.id
                      ? "bg-brown border-brown text-cream"
                      : currentStep === step.id
                      ? "border-brown text-brown"
                      : "border-beige text-brown/30"
                  }`}
                >
                  {currentStep > step.id ? <CheckCircle size={14} strokeWidth={1.5} /> : <step.icon size={14} strokeWidth={1.5} />}
                </div>
                <span
                  className={`text-[9px] tracking-widest uppercase hidden sm:block whitespace-nowrap ${
                    currentStep === step.id ? "text-brown" : "text-brown/30"
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-px transition-colors ${currentStep > step.id ? "bg-brown" : "bg-beige"}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="max-w-5xl mx-auto px-6 lg:px-12 pb-20">
        <AnimatePresence mode="wait">
          {/* Step 1: Garment, material, collar, then sleeve (shirt) or lining (kurta) */}
          {currentStep === 1 && (
            <motion.div key="step1" {...stepMotion}>
              <h2 className="font-serif text-2xl text-brown mb-2">What would you like?</h2>
              <p className="text-sm text-brown/50 mb-8 max-w-xl">Choose a shirt or a kurta, then how you'd like it made.</p>

              <div className="grid grid-cols-2 gap-4 max-w-xl mb-10">
                {GARMENTS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => chooseGarment(g.id)}
                    className={`text-left p-6 border transition-all ${
                      garment === g.id ? "border-brown bg-beige/40" : "border-beige hover:border-warm-beige"
                    }`}
                  >
                    <span className="flex items-center justify-between">
                      <span className="font-serif text-2xl text-brown">{g.label}</span>
                      {garment === g.id && <CheckCircle size={16} className="text-brown" strokeWidth={2} />}
                    </span>
                    <span className="block text-xs text-brown/50 mt-2">{g.text}</span>
                  </button>
                ))}
              </div>

              {garment && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 max-w-3xl">
                  <div>
                    <Choices title="Material" options={MATERIALS} value={material} onChange={setMaterial} />
                    {material === "Other material" && (
                      <div className="mt-4 max-w-sm">
                        <Label htmlFor="material-other" className="mb-2 block">Which material?</Label>
                        <Input
                          id="material-other"
                          placeholder="e.g. Linen, Chanderi"
                          value={materialOther}
                          onChange={(e) => setMaterialOther(e.target.value)}
                          maxLength={200}
                        />
                      </div>
                    )}
                  </div>
                  <Choices title="Collar" options={COLLARS[garment]} value={collar} onChange={setCollar} />
                  {garment === "shirt" ? (
                    <Choices title="Sleeve" options={SLEEVES} value={sleeve} onChange={setSleeve} />
                  ) : (
                    <Choices title="Lining" options={LININGS} value={lining} onChange={setLining} />
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Step 2: Size and measurements */}
          {currentStep === 2 && (
            <motion.div key="step2" {...stepMotion}>
              <h2 className="font-serif text-2xl text-brown mb-2">Your Size</h2>
              <p className="text-sm text-brown/50 mb-8 max-w-xl">
                Pick M or L. We fill in the measurements from our size chart; change any of them if you need a different
                fit. All measurements are in inches.
              </p>

              <div className="flex gap-3 mb-10">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => chooseSize(s)}
                    className={`w-16 h-16 border font-serif text-xl transition-all ${
                      size === s ? "border-brown bg-brown text-cream" : "border-warm-beige text-brown hover:border-brown"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              {size && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-10 gap-y-6 max-w-2xl">
                  {MEASUREMENTS.map((m) => (
                    <div key={m}>
                      <Label htmlFor={`m-${m}`} className="mb-2 block">{lengthLabel(garment, m)}</Label>
                      <div className="flex items-end gap-2">
                        <Input
                          id={`m-${m}`}
                          type="number"
                          step="0.5"
                          min="0"
                          value={measurements[m] ?? ""}
                          onChange={(e) => setMeasurements((prev) => ({ ...prev, [m]: e.target.value }))}
                          className="flex-1"
                        />
                        <span className="text-xs text-brown/40 pb-3">inches</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 p-4 bg-beige/40 max-w-xl">
                <p className="text-xs text-brown/50">
                  <strong className="text-brown">Need help measuring?</strong> Our team can guide you on WhatsApp at{" "}
                  <a href={`https://wa.me/${SITE.whatsappNumber}`} className="underline hover:text-brown">
                    {SITE.phoneDisplay}
                  </a>
                </p>
              </div>
            </motion.div>
          )}

          {/* Step 3: Review, notes, contact, submit */}
          {currentStep === 3 && (
            <motion.div key="step3" {...stepMotion}>
              <h2 className="font-serif text-2xl text-brown mb-2">Review & Submit</h2>
              <p className="text-sm text-brown/50 mb-8 max-w-xl">Check your choices, add anything else we should know, and send.</p>

              <div className="max-w-xl space-y-6">
                <div className="border border-beige p-5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs tracking-widest uppercase text-brown/40">Your {garmentName(garment)}</p>
                    <button onClick={() => setCurrentStep(1)} className="text-xs text-brown/50 underline hover:text-brown">Change</button>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-xs">
                    <span className="text-brown/50">Material</span>
                    <span className="text-brown font-medium">{material === "Other material" ? materialOther : material}</span>
                    <span className="text-brown/50">Collar</span>
                    <span className="text-brown font-medium">{collar}</span>
                    <span className="text-brown/50">{garment === "kurta" ? "Lining" : "Sleeve"}</span>
                    <span className="text-brown font-medium">{garment === "kurta" ? lining : sleeve}</span>
                  </div>
                </div>

                <div className="border border-beige p-5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs tracking-widest uppercase text-brown/40">Size {size}</p>
                    <button onClick={() => setCurrentStep(2)} className="text-xs text-brown/50 underline hover:text-brown">Change</button>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-xs">
                    {MEASUREMENTS.map((m) => (
                      <React.Fragment key={m}>
                        <span className="text-brown/50">{lengthLabel(garment, m)}</span>
                        <span className="text-brown font-medium">{measurements[m]}"</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes" className="mb-2 block">Additional notes (optional)</Label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value.slice(0, 1000))}
                    placeholder="e.g. This is for a wedding in December. Please keep the border on the sleeves."
                    rows={4}
                    className="w-full border-0 border-b border-warm-beige bg-transparent py-3 text-brown placeholder:text-brown/30 focus:outline-none focus:border-brown transition-colors text-sm resize-none"
                  />
                  <p className="text-xs text-brown/30 mt-2">{notes.length}/1000 characters</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div>
                    <Label htmlFor="cname" className="mb-2 block">Your Name</Label>
                    <Input id="cname" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
                  </div>
                  <div>
                    <Label htmlFor="cphone" className="mb-2 block">Phone / WhatsApp</Label>
                    <Input id="cphone" placeholder="+91 XXXXX XXXXX" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="cemail" className="mb-2 block">Email Address</Label>
                    <Input id="cemail" placeholder="your@email.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && <p className="mt-8 max-w-xl text-sm text-[#9A4A2A]">{error}</p>}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 max-w-xl">
          {currentStep > 1 ? (
            <button
              onClick={() => {
                setError(null);
                setCurrentStep((s) => s - 1);
              }}
              className="flex items-center gap-2 text-xs tracking-widest uppercase text-brown/50 hover:text-brown transition-colors"
            >
              <ArrowLeft size={12} strokeWidth={1.5} />
              Back
            </button>
          ) : (
            <div />
          )}

          {currentStep < 3 ? (
            <Button onClick={next} size="default">
              Continue
              <ArrowRight size={12} className="ml-2" strokeWidth={1.5} />
            </Button>
          ) : (
            <Button onClick={handleSubmit} size="default" disabled={sending}>
              {sending ? "Sending…" : "Submit Request"}
              <CheckCircle size={12} className="ml-2" strokeWidth={1.5} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
