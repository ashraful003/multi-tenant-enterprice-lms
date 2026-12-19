"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { BTN_OUTLINE, BTN_PRIMARY, useToast } from "@/components/learner/kit";
import { cn } from "@/lib/utils";
import { ControlBar, HoldDialog, Scrubber } from "./Controls";
import { useAttention, useShortcuts } from "./guards";
import { logEvent, useReporter } from "./reporting";
import { DONE, type PlaySession, type Range, type SlideMedia } from "./types";
import type { PlayerProps } from "./VideoPlayer";

const coveredWithin = (ranges: Range[], slide: SlideMedia) =>
  ranges.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, slide.offsetSec + slide.spanSec) - Math.max(a, slide.offsetSec)), 0);

/** §4.2 C: each page with its narration; the next one opens once this one is heard and read. */
export function SlidePlayer({ session, onAnswer, onElsewhere }: PlayerProps) {
  const { segment, progress, playSessionId } = session;
  const slides = (session.media as Extract<PlaySession["media"], { kind: "slides" }>).slides;
  const toast = useToast();
  const audio = useRef<HTMLAudioElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const high = useRef(progress.maxWatchedSec);
  const completed = useRef(DONE.includes(progress.status) || !!progress.firstCompletedAt);
  const read = useRef(new Set(progress.scrolledPages));
  const need = (slide: SlideMedia) => (slide.spanSec * segment.minWatchPct) / 100 - 0.25;

  const [done, setDone] = useState(() => new Set(slides.filter((s) => coveredWithin(progress.watchedRanges, s) >= need(s) && read.current.has(s.page)).map((s) => s.page)));
  const [index, setIndex] = useState(() => {
    const last = slides.findIndex((s) => s.page === progress.lastSlidePage);
    const firstOpen = slides.findIndex((s) => !done.has(s.page));
    return last >= 0 && (firstOpen < 0 || last <= firstOpen) ? last : Math.max(0, firstOpen);
  });
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [watched, setWatched] = useState(progress.watchedRanges);
  const [scrolled, setScrolled] = useState(false);
  const [dwelling, setDwelling] = useState(false);
  const slide = slides[index];
  const current = useRef(slide);
  current.current = slide;
  const free = () => completed.current && segment.allowSeekAfterComplete;

  const reporter = useReporter(segment.id, playSessionId, {
    onElsewhere: () => {
      audio.current?.pause();
      setDwelling(false);
      onElsewhere();
    },
    onBacklog: () => {
      audio.current?.pause();
      setDwelling(false);
      toast("No connection. Paused, so that nothing you watch goes uncounted.", "error");
    },
    onAnswer: (answer) => {
      if (DONE.includes(answer.status)) completed.current = true;
      setWatched(answer.watchedRanges);
      setDone(new Set((answer.slides ?? []).filter((s) => s.complete).map((s) => s.page)));
      if (answer.reason === "FORWARD_SKIP_OR_CLOCK_TAMPER") {
        high.current = answer.maxWatchedSec;
        const inSlide = Math.max(0, answer.maxWatchedSec - current.current.offsetSec);
        if (audio.current) audio.current.currentTime = inSlide;
        setTime(inSlide);
        reporter.restart(current.current.offsetSec + inSlide);
        toast("That part didn't count. Back to where your listening was verified.", "error");
      } else {
        high.current = Math.max(high.current, answer.maxWatchedSec);
      }
      onAnswer(answer);
    },
  });

  const state = () => ({ playbackRate: audio.current?.playbackRate ?? 1, slidePage: current.current.page, scrolledToEnd: read.current.has(current.current.page) });
  const flush = () => reporter.flush({ playbackRate: state().playbackRate, slidePage: current.current.page }); // keeps scrolledToEnd, so it is repeated until counted
  const active = playing || dwelling;

  // a new page: close the previous stretch and start following this one
  useEffect(() => {
    reporter.restart(slide.offsetSec, state());
    setScrolled(read.current.has(slide.page));
    setTime(0);
    setDwelling(false);
    page.current?.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // read = the last line of the transcript has been on screen (scrolled to, inside its box and the window)
  useEffect(() => {
    const sentinel = end.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || document.hidden) return;
        setScrolled(true);
        if (read.current.has(current.current.page)) return;
        read.current.add(current.current.page);
        reporter.flush({ slidePage: current.current.page, scrolledToEnd: true });
      },
      { threshold: 1 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [index, reporter]);

  const follow = (seconds: number) => {
    const position = current.current.offsetSec + Math.min(current.current.spanSec, seconds);
    setTime(Math.min(current.current.spanSec, seconds));
    high.current = Math.max(high.current, position);
    reporter.track(position);
    // ask the server to confirm as soon as this page looks finished
    if (!done.has(current.current.page) && read.current.has(current.current.page) && position - current.current.offsetSec >= need(current.current)) flush();
  };

  const play = () => {
    if (dwelling) return;
    if (audio.current!.ended && time < slide.spanSec - 0.1) setDwelling(true);
    else audio.current!.play().catch(() => undefined);
  };
  const stop = () => {
    audio.current?.pause();
    if (dwelling) {
      setDwelling(false);
      flush();
    }
  };
  const toggle = () => (active ? stop() : play());

  // a trainer's minimum time beyond the narration passes on this page, while it is in view
  useEffect(() => {
    if (!dwelling) return;
    let last = Date.now();
    let seconds = time;
    const timer = setInterval(() => {
      const now = Date.now();
      if (!document.hidden) seconds = Math.min(current.current.spanSec, seconds + (now - last) / 1000);
      last = now;
      follow(seconds);
      if (seconds >= current.current.spanSec) {
        setDwelling(false);
        flush();
      }
    }, 250);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dwelling]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(flush, 10_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const attention = useAttention({
    playing: () => !!audio.current && (!audio.current.paused || dwelling),
    stop,
    requireTabFocus: segment.requireTabFocus,
    idleSec: segment.idleCheckIntervalSec,
    onHold: (kind) => logEvent(segment.id, playSessionId, kind === "focus" ? "PAUSE_FOCUS_LOST" : "IDLE_CHECK_PROMPTED", { positionSec: slide.offsetSec + time }),
  });

  const allowed = () => (free() ? slide.spanSec : Math.max(0, high.current - slide.offsetSec));
  const requestSeek = (seconds: number) => {
    let target = Math.max(0, Math.min(slide.audioDurationSec, seconds));
    if (target > allowed() + 0.5) {
      toast("You can skip ahead once you have listened to this part.", "error");
      logEvent(segment.id, playSessionId, "SEEK_BLOCKED", { positionSec: slide.offsetSec + time });
      target = allowed();
    }
    audio.current!.currentTime = target;
    setTime(target);
  };
  const changeRate = (next: number) => {
    if (next > segment.maxPlaybackRate + 0.001) return toast("Playback speed is locked for this segment.", "error");
    audio.current!.playbackRate = next;
  };

  const ready = done.has(slide.page) || free();
  const go = (to: number) => {
    stop();
    flush();
    setIndex(to);
  };

  useShortcuts({
    " ": toggle,
    k: toggle,
    ArrowLeft: () => requestSeek(time - 5),
    ArrowRight: () => requestSeek(time + 5),
    l: () => requestSeek(time + 10),
    ">": () => changeRate(rate + 0.25),
    "<": () => changeRate(Math.max(1, rate - 0.25)),
    PageUp: () => index > 0 && go(index - 1),
    PageDown: () => ready && index < slides.length - 1 && go(index + 1),
  });

  const percent = Math.min(100, Math.round((coveredWithin(watched, slide) / slide.spanSec) * 100));

  return (
    <div className="space-y-3">
      <div className="flex h-[42vh] min-h-[180px] items-center justify-center rounded-lg border border-[#e3e9f5] bg-[#f8faff]">
        <img key={slide.imageUrl} src={slide.imageUrl} alt={`Page ${slide.page}`} className="h-full w-full object-contain" />
      </div>
      <div ref={page} tabIndex={0} role="region" aria-label={`Transcript of page ${slide.page}`} className="max-h-32 overflow-y-auto rounded-lg border border-[#e3e9f5] bg-white px-4 py-3 text-[#1f2a4d]">
        <p className="whitespace-pre-line">{slide.transcript}</p>
        <span ref={end} className="block h-px" />
      </div>

      <audio
        ref={audio}
        key={slide.audioUrl}
        src={slide.audioUrl}
        preload="auto"
        muted={muted}
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = rate;
          const resume = progress.lastSlidePage === slide.page ? progress.lastPositionSec - slide.offsetSec : 0;
          if (resume > 1 && resume < slide.audioDurationSec - 1) e.currentTarget.currentTime = resume;
        }}
        onPlay={(e) => {
          if (segment.requireTabFocus && document.hidden) return e.currentTarget.pause();
          setPlaying(true);
        }}
        onPause={() => {
          setPlaying(false);
          flush();
        }}
        onTimeUpdate={(e) => {
          const element = e.currentTarget;
          if (element.seeking || element.paused) return;
          if (!free() && element.currentTime > allowed() + 1.5) return;
          follow(element.currentTime);
        }}
        onSeeking={(e) => {
          if (!free() && e.currentTarget.currentTime > allowed() + 1) e.currentTarget.currentTime = allowed();
        }}
        onRateChange={(e) => {
          const element = e.currentTarget;
          if (element.playbackRate > segment.maxPlaybackRate + 0.001) {
            logEvent(segment.id, playSessionId, "RATE_OVERRIDE_ATTEMPT", { attemptedRate: element.playbackRate });
            element.playbackRate = rate;
            return;
          }
          flush();
          reporter.flush({ playbackRate: element.playbackRate });
          setRate(element.playbackRate);
        }}
        onEnded={() => {
          follow(slide.audioDurationSec);
          if (slide.spanSec > slide.audioDurationSec + 0.1) setDwelling(true);
          else flush();
        }}
      />

      <Scrubber duration={slide.spanSec} position={time} highWater={high.current} offset={slide.offsetSec} watched={watched} free={free()} onSeek={requestSeek} />
      <ControlBar playing={active} onToggle={toggle} position={time} duration={slide.spanSec} rate={rate} maxRate={segment.maxPlaybackRate} onRate={changeRate} muted={muted} onMute={() => setMuted(!muted)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className={cn(BTN_OUTLINE, "h-10")} disabled={index === 0} onClick={() => go(index - 1)}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        <p className="text-sm text-[#5b6786]" role="status">
          Page {index + 1} of {slides.length} · {ready ? "done" : `${percent}% heard (need ${segment.minWatchPct}%)${scrolled ? "" : " · scroll to the end"}`}
        </p>
        <button type="button" className={cn(BTN_PRIMARY, "h-10")} disabled={!ready || index === slides.length - 1} onClick={() => go(index + 1)}>
          {ready ? null : <Lock className="h-4 w-4" />} Next slide <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <HoldDialog
        hold={attention.hold}
        onResume={() => {
          if (attention.hold === "idle") logEvent(segment.id, playSessionId, "IDLE_CHECK_CONFIRMED");
          attention.release();
          play();
        }}
      />
    </div>
  );
}
