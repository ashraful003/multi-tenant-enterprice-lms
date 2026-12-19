"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, type VideoHTMLAttributes } from "react";

/** A <video> that plays an HLS manifest everywhere (hls.js where the browser cannot by itself). */
export const HlsVideo = forwardRef<HTMLVideoElement, VideoHTMLAttributes<HTMLVideoElement> & { src: string }>(function HlsVideo(
  { src, ...props },
  ref,
) {
  const video = useRef<HTMLVideoElement>(null);
  useImperativeHandle(ref, () => video.current!, []);

  useEffect(() => {
    const element = video.current;
    if (!element || !src) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("hls.js").then(({ default: Hls }) => {
      if (cancelled) return;
      if (Hls.isSupported()) {
        const hls = new Hls();
        hls.loadSource(src);
        hls.attachMedia(element);
        dispose = () => hls.destroy();
      } else {
        element.src = src;
      }
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [src]);

  return <video ref={video} playsInline {...props} />;
});
