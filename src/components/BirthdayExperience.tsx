"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { BirthdayContent } from "@/types/birthday";

type Photo = BirthdayContent["photos"][number];
type Stage = "pin" | "gift" | "story";

const sunflowers = Array.from({ length: 18 }, (_, index) => ({
  left: `${(index * 37 + 8) % 100}%`,
  delay: `${(index % 9) * -1.7}s`,
  duration: `${13 + (index % 7) * 2}s`,
  size: `${15 + (index % 4) * 3}px`
}));

function SunflowerIllustration({ flowers, selected, onSelect }: {
  flowers: BirthdayContent["flowers"];
  selected: number;
  onSelect: (index: number) => void;
}) {
  return (
    <svg viewBox="0 0 280 300" className="mx-auto w-full max-w-[280px]" role="group" aria-label="Bunga matahari dengan lima kelopak interaktif">
      <path d="M140 151 C137 193 145 228 140 278" fill="none" stroke="#77864d" strokeWidth="8" strokeLinecap="round" />
      <path d="M139 211 C111 184 90 193 94 211 C107 228 127 225 141 217 M142 239 C166 214 188 221 182 239 C169 253 151 250 140 245" fill="#839456" />
      {flowers.slice(0, 5).map((flower, index) => (
        <g
          key={flower.name}
          className={`petal-hit cursor-pointer outline-none ${selected === index ? "is-active" : ""}`}
          role="button"
          tabIndex={0}
          aria-label={`Tampilkan pesan ${index + 1}: ${flower.message}`}
          aria-pressed={selected === index}
          onClick={() => onSelect(index)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect(index);
            }
          }}
        >
          <g className="petal-sway" style={{ animationDelay: `${index * -0.65}s` }}>
            <path
              className="petal-shape"
              d="M140 139 C117 117 113 77 140 40 C167 77 163 117 140 139Z"
              transform={`rotate(${index * 72} 140 139)`}
              fill={flower.color}
              stroke={selected === index ? "#fff8df" : "#ffe8a3"}
              strokeWidth={selected === index ? "4" : "2"}
            />
          </g>
        </g>
      ))}
      <circle cx="140" cy="139" r="31" fill="#6c3e16" stroke="#392710" strokeWidth="3" />
      {Array.from({ length: 13 }, (_, index) => {
        const angle = index * 2.4;
        const radius = 6 + index * 1.45;
        return <circle key={index} cx={140 + Math.cos(angle) * radius} cy={139 + Math.sin(angle) * radius} r="2" fill="#eab84d" />;
      })}
      <ellipse cx="140" cy="282" rx="36" ry="5" fill="#130e07" opacity=".3" />
    </svg>
  );
}

export default function BirthdayExperience() {
  const [stage, setStage] = useState<Stage>("pin");
  const [birthday, setBirthday] = useState<BirthdayContent | null>(null);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [openingGift, setOpeningGift] = useState(false);
  const [selectedFlower, setSelectedFlower] = useState(0);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState("");
  const [cakeOpen, setCakeOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = birthday?.songs[trackIndex];

  async function verifyPin(value: string) {
    if (verifying) return;
    setVerifying(true);
    setPinError("");

    try {
      const response = await fetch("/api/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: value })
      });

      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setPinError(result.error ?? "Kode belum bisa diperiksa. Coba lagi, ya.");
        setPin("");
        return;
      }

      const result = (await response.json()) as { valid: boolean; error?: string };
      if (result.valid) {
        const contentResponse = await fetch("/api/content", { cache: "no-store" });
        if (!contentResponse.ok) {
          const error = (await contentResponse.json()) as { error?: string };
          setPinError(error.error ?? "Konten kejutan belum dapat dimuat.");
          setPin("");
          return;
        }

        const content = (await contentResponse.json()) as BirthdayContent;
        setBirthday(content);
        setStage("gift");
        setPin("");
      } else {
        setPinError(result.error ?? "Hmm, belum tepat. Coba ingat tanggal spesial kita, ya.");
        setPin("");
      }
    } catch {
      setPinError("Koneksi terputus. Periksa jaringanmu lalu coba lagi.");
      setPin("");
    } finally {
      setVerifying(false);
    }
  }

  function enterDigit(digit: string) {
    if (pin.length >= 6 || verifying) return;
    setPinError("");
    const nextPin = `${pin}${digit}`;
    setPin(nextPin);
    if (nextPin.length === 6) void verifyPin(nextPin);
  }

  function handlePinInput(value: string) {
    if (verifying) return;
    const nextPin = value.replace(/\D/g, "").slice(0, 6);
    setPinError("");
    setPin(nextPin);
    if (nextPin.length === 6) void verifyPin(nextPin);
  }

  function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    setAudioError("");
    void audio.play().then(() => setIsPlaying(true)).catch(() => {
      setIsPlaying(false);
      setAudioError("Audio belum dapat diputar. Coba pilih lagu lain.");
    });
  }

  function moveTrack(direction: -1 | 1) {
    if (!birthday || birthday.songs.length <= 1) return;
    setAudioError("");
    setTrackIndex((index) => (index + direction + birthday.songs.length) % birthday.songs.length);
    setCurrentTime(0);
    setIsPlaying(true);
  }

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    audio.load();
    if (isPlaying) {
      void audio.play().catch(() => {
        setIsPlaying(false);
        setAudioError("Audio belum dapat diputar. Coba pilih lagu lain.");
      });
    }
  }, [trackIndex, currentTrack]);

  useEffect(() => {
    if (!selectedPhoto && !cakeOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedPhoto(null);
        setCakeOpen(false);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedPhoto, cakeOpen]);

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {sunflowers.map((sunflower, index) => (
          <span
            key={index}
            className="sunflower"
            style={{ left: sunflower.left, animationDelay: sunflower.delay, animationDuration: sunflower.duration, fontSize: sunflower.size }}
          >
            🌻
          </span>
        ))}
      </div>

      {birthday && currentTrack && (
        <audio
          ref={audioRef}
          src={currentTrack.src}
          loop={birthday.songs.length === 1}
          preload="metadata"
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
          onEnded={() => moveTrack(1)}
          onError={() => {
            setIsPlaying(false);
            setAudioError("Tambahkan audio berlisensi di public/audio/jatuh-suka-tulus.mp3.");
          }}
        />
      )}

      {stage === "pin" && (
        <section className="relative z-10 flex min-h-screen items-center justify-center px-5 py-12">
          <div className="glass-card w-full max-w-[430px] rounded-[30px] px-7 py-10 text-center sm:px-12 sm:py-12">
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full border border-amber-200/20 bg-amber-200/[.07] text-3xl text-amber-200">♡</div>
            <p className="section-kicker mb-3 text-[10px] font-semibold uppercase">A little surprise</p>
            <h1 className="serif mb-3 text-4xl text-amber-100 sm:text-5xl">For You, My Hopeless Romantic</h1>
            <p className="mb-8 text-sm text-amber-100/65">Ada sesuatu yang kusimpan khusus untukmu.</p>
            <div className="relative mb-5 flex justify-center gap-3 rounded-xl focus-within:ring-2 focus-within:ring-amber-200/50" aria-label={`${pin.length} dari 6 angka terisi`}>
              {Array.from({ length: 6 }, (_, index) => (
                <span key={index} aria-hidden="true" className={`flex size-12 items-center justify-center rounded-xl border text-lg transition ${pin.length > index ? "border-amber-200/60 bg-amber-200/10 text-amber-100" : "border-white/15 bg-white/[.03] text-white/20"}`}>
                  {pin.length > index ? "●" : "·"}
                </span>
              ))}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={pin}
                disabled={verifying}
                aria-label="Masukkan PIN 6 digit"
                aria-describedby="pin-hint pin-error"
                onChange={(event) => handlePinInput(event.currentTarget.value)}
                className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
              />
            </div>
            <p id="pin-hint" className="mb-2 text-xs italic text-amber-100/55">Hint: our special date</p>
            <p className="mb-5 text-[11px] text-amber-100/45">Ketik PIN di kolom angka atau gunakan keypad.</p>
            <div className="mx-auto grid max-w-[270px] grid-cols-3 gap-2.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "delete"].map((key) => (
                <button
                  key={key}
                  type="button"
                  disabled={verifying}
                  onClick={() => {
                    if (key === "clear") { setPin(""); setPinError(""); }
                    else if (key === "delete") { setPin((value) => value.slice(0, -1)); setPinError(""); }
                    else enterDigit(key);
                  }}
                  aria-label={key === "clear" ? "Hapus semua angka" : key === "delete" ? "Hapus angka terakhir" : `Angka ${key}`}
                  className={`flex h-12 items-center justify-center rounded-xl border transition active:scale-95 disabled:opacity-40 ${key === "clear" || key === "delete" ? "border-white/5 bg-white/[.025] text-xs text-amber-100/55 hover:bg-white/10" : "border-white/10 bg-white/[.045] text-lg text-amber-50 hover:border-amber-200/40 hover:bg-amber-200/10"}`}
                >
                  {key === "clear" ? "clear" : key === "delete" ? "⌫" : key}
                </button>
              ))}
            </div>
            <p id="pin-error" className="mt-5 min-h-5 text-xs text-amber-200" aria-live="polite">
              {verifying ? "Membuka kejutanmu..." : pinError}
            </p>
          </div>
        </section>
      )}

      {stage === "gift" && birthday && (
        <section className="relative z-10 flex min-h-screen flex-col items-center justify-center px-5 py-16 text-center">
          <p className="section-kicker mb-4 text-[10px] font-semibold uppercase">A tiny box, a very big love</p>
          <h1 className="serif mb-3 text-4xl text-amber-100 sm:text-6xl">Just for you</h1>
          <p className="mb-12 text-sm text-amber-100/65">Tap the gift box to open it</p>
          <button
            type="button"
            onClick={() => {
              if (openingGift) return;
              setOpeningGift(true);
              window.setTimeout(() => setStage("story"), 1000);
            }}
            className={`relative mb-10 border-0 bg-transparent p-3 ${openingGift ? "gift-open pointer-events-none" : ""}`}
            aria-label="Buka kotak kado"
          >
            <svg viewBox="0 0 220 190" className="w-56 overflow-visible sm:w-64" aria-hidden="true">
              <g className="gift-bow">
                <path d="M108 43 C67 8 45 38 78 54 C91 60 102 53 110 48 C119 53 130 60 143 54 C177 38 153 8 112 43Z" fill="#f6c453" stroke="#fff0bd" strokeWidth="3" />
                <path d="M110 42 L104 60 L116 60 Z" fill="#d89c22" />
              </g>
              <g className="gift-lid">
                <rect x="38" y="65" width="144" height="27" rx="5" fill="#c68e27" />
                <rect x="99" y="65" width="22" height="27" fill="#ffe5a0" />
              </g>
              <g className="gift-box">
                <path d="M48 91 H172 V163 Q172 169 166 169 H54 Q48 169 48 163Z" fill="#9b6820" />
                <path d="M99 92 H121 V169 H99Z" fill="#ffe5a0" />
                <path d="M48 91 H172" stroke="#fff0bd" strokeWidth="2" opacity=".65" />
              </g>
              <path d="M53 176 Q110 184 167 176" fill="none" stroke="#fbbf24" strokeWidth="2" opacity=".5" />
            </svg>
          </button>
          <p className="serif text-xl italic text-amber-100/80">Dari cowo aneh</p>
          <MusicButton isPlaying={isPlaying} onClick={toggleMusic} />
        </section>
      )}

      {stage === "story" && birthday && (
        <div className="relative z-10 mx-auto w-full max-w-5xl px-5 pb-24 sm:px-8">
          <header id="top" className="flex min-h-[92vh] flex-col items-center justify-center py-16 text-center">
            <p className="section-kicker mb-5 text-[10px] font-semibold uppercase">A day made for you</p>
            <div className="mb-7 text-4xl text-amber-200/80" aria-hidden="true">✦　🌻　✦</div>
            <h1 className="serif text-5xl leading-[1.05] text-amber-100 sm:text-7xl">Happy Birthday<br /><span className="italic text-[#f6c453]">{birthday.name}</span></h1>
            <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-amber-100/65 sm:text-base">{birthday.greeting}</p>
            <p className="mt-6 text-xs tracking-[.24em] text-amber-200/55">{birthday.specialDate}</p>
            <a href="#playlist" className="mt-12 flex size-11 items-center justify-center rounded-full border border-amber-100/20 text-amber-100/65 transition hover:bg-white/10" aria-label="Scroll ke kejutan">↓</a>
          </header>

          <section id="playlist" className="scroll-mt-12 py-16 sm:py-20">
            <SectionHeading eyebrow="SPECIAL MUSIC" title="Jatuh Suka - Tulus" />
            <div className="glass-card mx-auto mt-10 max-w-xl rounded-[26px] p-5 sm:p-8">
              <div className="flex items-center gap-4 rounded-2xl bg-black/10 p-4">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-200/30 to-amber-500/10 text-2xl text-amber-100">♫</div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate font-medium text-amber-50">{currentTrack?.title ?? "Belum ada lagu"}</p>
                  <p className="truncate text-xs text-amber-100/55">{currentTrack?.artist ?? "Tambahkan lagu di data konten"}</p>
                </div>
                <span className={`size-2 rounded-full ${isPlaying ? "animate-pulse bg-amber-200" : "bg-white/25"}`} />
              </div>
              <div className="mt-5 flex items-center justify-center gap-7">
                {birthday.songs.length > 1 && <button type="button" onClick={() => moveTrack(-1)} className="text-xl text-amber-100/65 transition hover:text-amber-100" aria-label="Lagu sebelumnya">↶</button>}
                <button type="button" onClick={toggleMusic} className="flex size-12 items-center justify-center rounded-full bg-amber-200 text-xl text-[#392710] transition hover:scale-105" aria-label={isPlaying ? "Jeda musik" : "Putar musik"}>{isPlaying ? "Ⅱ" : "▶"}</button>
                {birthday.songs.length > 1 && <button type="button" onClick={() => moveTrack(1)} className="text-xl text-amber-100/65 transition hover:text-amber-100" aria-label="Lagu berikutnya">↷</button>}
              </div>
              <div className="mt-5 flex items-center gap-3 text-[10px] text-amber-100/45">
                <span>{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  value={Math.min(currentTime, duration || 0)}
                  onChange={(event) => {
                    const time = Number(event.target.value);
                    if (audioRef.current) audioRef.current.currentTime = time;
                    setCurrentTime(time);
                  }}
                  aria-label="Posisi lagu"
                  className="h-1 flex-1 cursor-pointer accent-amber-200"
                />
                <span>{formatTime(duration)}</span>
              </div>
              {audioError && <p className="mt-3 text-center text-xs text-amber-200/80" role="status">{audioError}</p>}
              <div className="mt-6 space-y-1">
                {birthday.songs.map((song, index) => (
                  <button
                    key={song.src}
                    type="button"
                    onClick={() => {
                      if (index === trackIndex) toggleMusic();
                      else {
                        setAudioError("");
                        setTrackIndex(index);
                        setCurrentTime(0);
                        setIsPlaying(true);
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[.06] ${index === trackIndex ? "text-amber-100" : "text-amber-100/60"}`}
                  >
                    <span className="w-5 text-center text-xs">{index === trackIndex && isPlaying ? "♫" : String(index + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{song.title}</span>
                    <span className="text-xs">{index === trackIndex && isPlaying ? "Ⅱ" : "▶"}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section id="bouquet" className="scroll-mt-12 py-16 text-center sm:py-20">
            <SectionHeading eyebrow="A SUNFLOWER FOR YOU" title="Five little petals" subtitle="Tekan tiap kelopak untuk membaca pesan kecil dariku." />
            <div className="glass-card mx-auto mt-10 max-w-xl rounded-[28px] px-6 py-8 sm:px-12">
              <SunflowerIllustration flowers={birthday.flowers} selected={selectedFlower} onSelect={setSelectedFlower} />
              <div key={selectedFlower} className="flower-pop mx-auto mt-1 max-w-sm rounded-2xl border border-amber-100/10 bg-black/10 px-5 py-4">
                <p className="mb-1 text-[10px] uppercase tracking-[.24em] text-amber-200/65">{birthday.flowers[selectedFlower].name}</p>
                <p className="serif text-lg leading-7 text-amber-50/90">{birthday.flowers[selectedFlower].message}</p>
              </div>
            </div>
          </section>

          <section id="letter" className="scroll-mt-12 py-16 sm:py-20">
            <SectionHeading eyebrow="A LETTER FOR YOU" title="A few words from my heart" />
            <article className="letter-paper relative mx-auto mt-10 max-w-2xl overflow-hidden rounded-[26px] p-7 sm:p-12">
              <div className="pointer-events-none absolute inset-3 rounded-[20px] border border-[#76562f]/15" />
              <span className="absolute right-8 top-6 text-3xl text-[#9b7041]/70" aria-hidden="true">♡</span>
              <p className="relative mb-7 text-xs tracking-[.2em] text-[#765b38]/75">{birthday.letterDate}</p>
              <div className="relative space-y-4">
                {birthday.letter.map((paragraph) => <p key={paragraph} className="serif text-base leading-8 text-[#49351f] sm:text-lg">{paragraph}</p>)}
              </div>
            </article>
          </section>

          <section id="photos" className="scroll-mt-12 py-16 sm:py-20">
            <SectionHeading eyebrow="OUR PHOTO MEMORIES" title="Little moments, forever ours" subtitle="Klik sebuah foto untuk melihatnya lebih dekat." />
            <div className="mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-4 px-1 sm:gap-8">
              {birthday.photos.map((photo, index) => (
                <button
                  key={photo.image}
                  type="button"
                  onClick={() => setSelectedPhoto(photo)}
                  className={`polaroid rounded-sm bg-[#fff9f5] p-2 pb-4 text-left shadow-[0_12px_30px_rgba(8,3,8,.25)] ${index % 2 === 0 ? "-rotate-2" : "rotate-2"}`}
                  aria-label={`Perbesar foto: ${photo.caption}`}
                >
                  <Image src={photo.image} alt={photo.caption} width={600} height={720} className="aspect-[4/5] w-full object-cover" />
                  <span className="serif mt-3 block text-center text-sm text-[#68404b]">{photo.caption}</span>
                </button>
              ))}
            </div>
          </section>

          <footer className="py-16 text-center sm:py-20">
            <div className="mx-auto mb-7 h-px w-20 bg-gradient-to-r from-transparent via-amber-200/70 to-transparent" />
            <p className="section-kicker mb-4 text-[10px] font-semibold uppercase">Until all our tomorrows</p>
            <h2 className="serif text-4xl text-amber-100 sm:text-5xl">One more wish, my &quot;friend&quot;</h2>
            <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-amber-100/65">{birthday.closing}</p>
            <button type="button" onClick={() => setCakeOpen(true)} className="mt-9 rounded-full bg-amber-200 px-7 py-3 text-sm font-medium text-[#392710] shadow-[0_8px_30px_rgba(251,191,36,.18)] transition hover:-translate-y-0.5 hover:bg-amber-100">Make a birthday wish <span aria-hidden="true">♡</span></button>
            <p className="serif mt-12 text-sm italic text-amber-100/40">dari cowo aneh</p>
          </footer>
          <MusicButton isPlaying={isPlaying} onClick={toggleMusic} />
        </div>
      )}

      {selectedPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#110d07]/90 p-5 backdrop-blur-md" role="presentation" onClick={() => setSelectedPhoto(null)}>
          <div className="modal-in relative max-h-[90vh] w-full max-w-2xl rounded-2xl bg-[#fff9f5] p-3 pb-5 text-center shadow-2xl" role="dialog" aria-modal="true" aria-label={selectedPhoto.caption} onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => setSelectedPhoto(null)} className="absolute right-5 top-5 z-10 flex size-9 items-center justify-center rounded-full bg-black/55 text-xl text-white" aria-label="Tutup foto">×</button>
            <Image src={selectedPhoto.image} alt={selectedPhoto.caption} width={1000} height={800} className="max-h-[72vh] w-full rounded-lg object-contain" />
            <p className="serif mt-4 text-xl text-[#624a29]">{selectedPhoto.caption}</p>
          </div>
        </div>
      )}

      {cakeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#110d07]/85 p-5 backdrop-blur-md" role="presentation" onClick={() => setCakeOpen(false)}>
          <div className="modal-in glass-card relative w-full max-w-sm rounded-[28px] px-7 py-10 text-center" role="dialog" aria-modal="true" aria-labelledby="cake-title" onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => setCakeOpen(false)} className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full border border-white/10 text-xl text-amber-100/70 hover:bg-white/10" aria-label="Tutup kue">×</button>
            <div className="mb-4 text-7xl" aria-hidden="true">🎂</div>
            <p className="section-kicker mb-2 text-[10px] font-semibold uppercase">One wish, just for you</p>
            <h2 id="cake-title" className="serif text-3xl text-amber-100">Make it a good one!</h2>
            <p className="mt-3 text-sm leading-6 text-amber-100/65">Pejamkan mata, tiup lilinnya, dan semoga doamu segera jadi nyata. ♡</p>
            <button type="button" onClick={() => setCakeOpen(false)} className="mt-7 rounded-full border border-amber-100/25 px-6 py-2 text-xs text-amber-100 transition hover:bg-amber-100/10">Selesai ♡</button>
          </div>
        </div>
      )}
    </main>
  );
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="text-center">
      <p className="section-kicker mb-3 text-[9px] font-semibold uppercase sm:text-[10px]">{eyebrow}</p>
      <h2 className="serif section-title text-3xl sm:text-4xl">{title}</h2>
      {subtitle && <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-amber-100/55">{subtitle}</p>}
    </div>
  );
}

function MusicButton({ isPlaying, onClick }: { isPlaying: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-5 right-5 z-30 flex size-12 items-center justify-center rounded-full border border-amber-100/30 bg-[#5a421a]/90 text-xl text-amber-100 shadow-[0_8px_30px_rgba(9,6,3,.35)] backdrop-blur transition hover:scale-105 sm:bottom-7 sm:right-7"
      aria-label={isPlaying ? "Jeda musik" : "Putar musik"}
      title={isPlaying ? "Jeda musik" : "Putar musik"}
    >
      {isPlaying ? "Ⅱ" : "♫"}
    </button>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}
