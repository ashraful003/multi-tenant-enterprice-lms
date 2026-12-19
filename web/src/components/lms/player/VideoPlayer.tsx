"use client";

import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/learner/kit";
import { HlsVideo } from "../HlsVideo";
import { ControlBar, HoldDialog, Scrubber } from "./Controls";
import { useAttention, useShortcuts } from "./guards";
import { logEvent, useReporter } from "./reporting";
import { DONE, type Answer, type PlaySession } from "./types";

export interface PlayerProps {
  session: PlaySession;
  onAnswer: (answer: Answer) => void;
  onElsewhere: () => void;
}

/** §4.2: a video segment with no native controls; seeking forward is earned by watching. */
export function VideoPlayer({ session, onAnswer, onElsewhere }: PlayerProps) {
  const { segment, progress, playSessionId } = session;
  const media = session.media as Extract<PlaySession["media"], { kind: "video" }>;
  const duration = segment.durationSec;
  const toast = useToast();
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const high = useRef(progress.maxWatchedSec);
  const completed = useRef(DONE.includes(progress.status) || !!progress.firstCompletedAt);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [watched, setWatched] = useState(progress.watchedRanges);
  const free = () => completed.current && segment.allowSeekAfterComplete;

  const seekTo = (seconds: number) => {
    const element = video.current!;
    element.currentTime = media.startSec + Math.max(0, Math.min(duration, seconds));
    setPosition(Math.max(0, Math.min(duration, seconds)));
  };

  const reporter = useReporter(segment.id, playSessionId, {
    onElsewhere: () => {
      video.current?.pause();
      onElsewhere();
    },
    onBacklog: () => {
      video.current?.pause();
      toast("No connection. Paused, so that nothing you watch goes uncounted.", "error");
    },
    onAnswer: (answer) => {
      if (DONE.includes(answer.status)) completed.current = true;
      setWatched(answer.watchedRanges);
      if (answer.reason === "FORWARD_SKIP_OR_CLOCK_TAMPER") {
        // the server did not count it: go back to what it did count
        high.current = answer.maxWatchedSec;
        seekTo(answer.maxWatchedSec);
        reporter.restart(answer.maxWatchedSec);
        toast("That part didn't count. Back to where your viewing was verified.", "error");
      } else {
        high.current = Math.max(high.current, answer.maxWatchedSec);
      }
      onAnswer(answer);
    },
  });

  const play = () => video.current?.play().catch(() => undefined);
  const toggle = () => (video.current?.paused ? play() : video.current?.pause());

  const attention = useAttention({
    playing: () => !!video.current && !video.current.paused,
    stop: () => video.current?.pause(),
    requireTabFocus: segment.requireTabFocus,
    idleSec: segment.idleCheckIntervalSec,
    onHold: (kind) => logEvent(segment.id, playSessionId, kind === "focus" ? "PAUSE_FOCUS_LOST" : "IDLE_CHECK_PROMPTED", { positionSec: position }),
  });

  const blockedSeek = () => {
    toast("You can skip ahead once you have watched this part.", "error");
    logEvent(segment.id, playSessionId, "SEEK_BLOCKED", { positionSec: position });
  };
  const requestSeek = (seconds: number) => {
    if (!free() && seconds > high.current + 0.5) {
      blockedSeek();
      seekTo(high.current);
    } else {
      seekTo(seconds);
    }
  };
  const changeRate = (next: number) => {
    if (next > segment.maxPlaybackRate + 0.001) return toast("Playback speed is locked for this segment.", "error");
    video.current!.playbackRate = next;
  };

  useShortcuts({
    " ": toggle,
    k: toggle,
    ArrowLeft: () => seekTo(position - 5),
    j: () => seekTo(position - 10),
    ArrowRight: () => requestSeek(position + 5),
    l: () => requestSeek(position + 10),
    ">": () => changeRate(rate + 0.25),
    "<": () => changeRate(Math.max(1, rate - 0.25)),
  });

  // every 10 s of playback
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => reporter.flush(), 10_000);
    return () => clearInterval(timer);
  }, [playing, reporter]);

  const gap = (() => {
    let end = 0;
    for (const [from, to] of watched) {
      if (from > end + 1) break;
      end = Math.max(end, to);
    }
    return end < duration - 1 ? end : null;
  })();
  const atEnd = position >= duration - 0.2;

  return (
    <div ref={frame} className="space-y-3 rounded-xl bg-white">
      <HlsVideo
        ref={video}
        src={media.hlsUrl}
        className="aspect-video w-full rounded-lg bg-black"
        controls={false}
        disablePictureInPicture
        controlsList="nodownload noplaybackrate noremoteplayback"
        onContextMenu={(e) => e.preventDefault()}
        onClick={toggle}
        onLoadedMetadata={() => {
          const last = progress.lastPositionSec;
          seekTo(last >= duration - 1 ? 0 : Math.min(last, high.current));
        }}
        onPlay={(e) => {
          if (segment.requireTabFocus && document.hidden) return e.currentTarget.pause();
          if (atEnd) seekTo(0);
          setPlaying(true);
        }}
        onPause={() => {
          setPlaying(false);
          reporter.flush();
        }}
        onTimeUpdate={(e) => {
          const element = e.currentTarget;
          const now = Math.max(0, Math.min(duration, element.currentTime - media.startSec));
          if (element.seeking) return;
          setPosition(now);
          if (element.paused) return;
          if (!free() && now > high.current + 1.5) return; // being clamped by onSeeking
          high.current = Math.max(high.current, now);
          reporter.track(now);
          if (element.currentTime >= media.endSec - 0.1) {
            reporter.track(duration);
            element.pause();
            setPosition(duration);
          }
        }}
        onSeeking={(e) => {
          const element = e.currentTarget;
          const now = element.currentTime - media.startSec;
          if (now < -0.5) element.currentTime = media.startSec;
          else if (!free() && now > high.current + 1) {
            element.currentTime = media.startSec + high.current;
            blockedSeek();
          }
        }}
        onRateChange={(e) => {
          const element = e.currentTarget;
          if (element.playbackRate > segment.maxPlaybackRate + 0.001) {
            logEvent(segment.id, playSessionId, "RATE_OVERRIDE_ATTEMPT", { attemptedRate: element.playbackRate });
            element.playbackRate = rate;
            toast("Playback speed is locked for this segment.", "error");
            return;
          }
          reporter.flush();
          reporter.flush({ playbackRate: element.playbackRate });
          setRate(element.playbackRate);
        }}
      />
      <Scrubber duration={duration} position={position} highWater={high.current} watched={watched} free={free()} onSeek={requestSeek} />
      <ControlBar
        playing={playing}
        onToggle={toggle}
        position={position}
        duration={duration}
        rate={rate}
        maxRate={segment.maxPlaybackRate}
        onRate={changeRate}
        muted={muted}
        onMute={() => {
          video.current!.muted = !muted;
          setMuted(!muted);
        }}
        onFullscreen={() => frame.current?.requestFullscreen?.()}
      />
      {atEnd && !completed.current && gap !== null && (
        <p role="status" className="rounded-md bg-[#fff7e6] p-3 text-sm text-[#8a5a00]">
          Some parts haven&apos;t counted yet (not green above).{" "}
          <button type="button" className="font-semibold underline" onClick={() => { seekTo(gap); play(); }}>
            Play them
          </button>
        </p>
      )}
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
