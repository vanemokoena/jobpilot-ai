const P: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h14V10", search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  file: "M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h6",
  user: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  eyeoff: "M17.9 17.9A10 10 0 0112 19c-6 0-10-7-10-7a18 18 0 014.1-5M9.9 5.2A9 9 0 0112 5c6 0 10 7 10 7a18 18 0 01-2.2 3.2M1 1l22 22M14.1 14.1a3 3 0 01-4.2-4.2",
  mail: "M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zM22 6l-10 7L2 6", lock: "M5 11h14v10H5zM8 11V7a4 4 0 018 0v4",
  sparkles: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  briefcase: "M3 7h18v13H3zM8 7V4h8v3M3 13h18", pin: "M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  download: "M12 3v12M7 10l5 5 5-5M4 21h16", upload: "M12 15V3M7 8l5-5 5 5M4 21h16", check: "M5 13l4 4L19 7",
  chart: "M4 20V10M10 20V4M16 20v-8M22 20H2", code: "M16 18l6-6-6-6M8 6l-6 6 6 6", clock: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2",
  globe: "M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6", shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
};
export function Icon({ n, size = 18 }: { n: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
}
