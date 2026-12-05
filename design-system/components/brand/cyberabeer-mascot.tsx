/**
 * CyberAbeer mascot (the founder's green robot, the same asset the Labs
 * guide uses) as a small living badge placed beside tools and guides
 * (2026-12-05, CEO instruction: "use the same colors and the same
 * character ... next to the tools ... keep our spirit there"). Muted,
 * looping, decorative; a still poster is not needed because the video
 * is small and starts at once.
 */
const SRC = `/mascot/${encodeURIComponent(
  "A cute green agile character with robot-like features but more organic and playful, funny looking with cybersecurity theme, animated movement, friendly and approachable design, tech-inspired but not fully robotic.mp4"
)}`;

export function CyberAbeerMascot({ size = 140, className = "" }: { size?: number; className?: string }) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-3xl border border-border shadow-lg ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <video
        src={SRC}
        autoPlay
        muted
        loop
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        preload="metadata"
        className="h-full w-full scale-[1.35] object-cover"
      />
    </div>
  );
}
