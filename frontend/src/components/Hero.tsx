import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Copy, Check, MessageCircle, Sparkles, Monitor, Gamepad2 } from "lucide-react";
import type { SiteSettings } from "../types";
import { useReducedMotion } from "../lib/hooks";
import ServerStatus from "./ServerStatus";

interface Props {
  settings: SiteSettings | null;
}

function JoinCard({
  edition, Icon, host, port, tone,
}: {
  edition: string;
  Icon: React.ComponentType<{ className?: string }>;
  host: string;
  port: string;
  tone: "java" | "bedrock";
}) {
  const [copied, setCopied] = useState(false);
  const cleanPort = (port || "").trim();
  const needsPort = tone === "bedrock" || (cleanPort.length > 0 && cleanPort !== "25565");
  const display = needsPort && cleanPort ? `${host}:${cleanPort}` : host;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(display);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* ignore */ }
  };

  const borderClass = tone === "java"
    ? "border-primary/30 hover:border-primary/60"
    : "border-secondary/30 hover:border-secondary/60";
  const iconClass = tone === "java" ? "text-primary" : "text-secondary";

  return (
    <button
      type="button"
      onClick={copy}
      className={`group text-left rounded-xl border bg-surface/60 backdrop-blur-sm p-4 transition-all ${borderClass}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${iconClass}`} />
          <span className="text-xs font-semibold uppercase tracking-wider">{edition}</span>
        </div>
        {copied ? (
          <Check className={`w-4 h-4 ${iconClass}`} />
        ) : (
          <Copy className="w-4 h-4 text-text-muted group-hover:text-text transition-colors" />
        )}
      </div>
      <div className="font-mono text-sm break-all">
        {host}
        {needsPort && cleanPort && <span className="text-text-muted">:{cleanPort}</span>}
      </div>
      <div className="text-[10px] text-text-muted mt-1">
        {copied ? "Copied to clipboard" : "Click to copy address"}
      </div>
    </button>
  );
}

export default function Hero({ settings }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".hero-anim",
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: "power3.out" }
      );
    }, ref);
    return () => ctx.revert();
  }, [reduced, settings]);

  const ip = settings?.serverIp || "play.konohamc.net";
  const javaPort = settings?.serverPort || "25565";
  const bedrockPort = settings?.bedrockPort || "19132";
  const discord = settings?.discordUrl || "https://discord.gg/konohamc";
  const javaOn = settings?.javaEnabled !== "false";
  const bedrockOn = settings?.bedrockEnabled !== "false";
  const hasJoin = javaOn || bedrockOn;

  const badgeText = javaOn && bedrockOn
    ? "Java and Bedrock Crossplay"
    : javaOn
    ? "Java Edition"
    : bedrockOn
    ? "Bedrock Edition"
    : "Minecraft Server";

  return (
    <section
      id="home"
      ref={ref}
      className="relative pt-32 pb-20 sm:pb-28 overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 20% 20%, rgba(34,197,94,0.15), transparent 45%), radial-gradient(circle at 80% 60%, rgba(16,185,129,0.12), transparent 45%), #0a0e17",
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#e5e7eb 1px, transparent 1px), linear-gradient(90deg, #e5e7eb 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div>
          <div className="hero-anim inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            {badgeText}
          </div>

          <h1 className="hero-anim text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-4">
            {settings?.heroTitle || "Welcome to KonohaMC"}
          </h1>

          <p className="hero-anim text-lg text-text-muted mb-8 max-w-xl">
            {settings?.heroSubtitle || "Join a thriving world of survival, economy, and events."}
          </p>

          {hasJoin && (
            <div className={`hero-anim grid gap-3 mb-5 ${javaOn && bedrockOn ? "sm:grid-cols-2" : "sm:max-w-sm"}`}>
              {javaOn && (
                <JoinCard
                  edition="Java Edition"
                  Icon={Monitor}
                  host={ip}
                  port={javaPort}
                  tone="java"
                />
              )}
              {bedrockOn && (
                <JoinCard
                  edition="Bedrock Edition"
                  Icon={Gamepad2}
                  host={ip}
                  port={bedrockPort}
                  tone="bedrock"
                />
              )}
            </div>
          )}

          <div className="hero-anim flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <a
              href={discord}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-background font-semibold hover:brightness-110 transition-all"
            >
              <MessageCircle className="w-4 h-4" /> Join Discord
            </a>
            {settings?.serverVersion && (
              <span className="text-xs text-text-muted">
                Server version <span className="text-text font-mono">{settings.serverVersion}</span>
              </span>
            )}
          </div>
        </div>

        <div className="hero-anim">
          <ServerStatus />
        </div>
      </div>
    </section>
  );
}