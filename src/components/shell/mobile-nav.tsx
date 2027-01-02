import { useNavigate } from "@tanstack/react-router";
import { Home, MessagesSquare, Mic, ShieldCheck, Square, Target } from "lucide-react";
import { useState } from "react";

import { SectionLink } from "@/components/omni/section-link";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useDictation } from "@/hooks/use-dictation";
import { omni, useCollection } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

const tab =
  "relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium tracking-wide text-muted-foreground";
const tabActive =
  "text-foreground after:absolute after:top-0 after:h-0.5 after:w-8 after:bg-primary";

function VoiceSheet() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const navigate = useNavigate();
  const dictation = useDictation((phrase) =>
    setText((current) => (current ? `${current} ${phrase}` : phrase)),
  );

  const send = () => {
    dictation.stop();
    omni.setDraft(text);
    setText("");
    setOpen(false);
    void navigate({ to: "/$env", params: { env: "intelligence" } });
  };

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) dictation.stop();
        setOpen(next);
      }}
    >
      <DrawerTrigger
        className="-mt-5 flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_32px_var(--glow)]"
        aria-label="Voice"
      >
        <Mic className="size-6" aria-hidden />
      </DrawerTrigger>
      <DrawerContent className="px-5 pb-8">
        <DrawerTitle className="headline mt-4 text-2xl">Voice</DrawerTitle>
        <DrawerDescription className="mt-1 text-sm text-muted-foreground">
          {dictation.supported
            ? "Speak and your words are written down by this browser. Then send them to Intelligence."
            : "This browser has no built-in dictation. Live voice conversation needs a speech-capable provider."}
        </DrawerDescription>
        <div className="mt-5 min-h-24 rounded-md border border-line bg-surface p-4 text-base">
          {text || (
            <span className="text-muted-foreground">
              {dictation.listening ? "Listening…" : "Your words appear here."}
            </span>
          )}
        </div>
        {dictation.error ? (
          <p className="mt-2 text-sm text-destructive">{dictation.error}</p>
        ) : null}
        <div className="mt-5 flex items-center gap-3">
          <Button
            size="lg"
            variant={dictation.listening ? "outline" : "default"}
            className="flex-1"
            disabled={!dictation.supported}
            onClick={dictation.listening ? dictation.stop : dictation.start}
          >
            {dictation.listening ? <Square /> : <Mic />}
            {dictation.listening ? "Stop" : "Start dictation"}
          </Button>
          <Button size="lg" variant="secondary" className="flex-1" disabled={!text} onClick={send}>
            Send to Intelligence
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/** Phone navigation: home, chat, voice, missions and approvals within thumb reach. */
export function MobileNav() {
  const missions = useCollection("missions");
  const approvals = useCollection("approvals");
  const running = missions.filter((mission) => mission.status === "running").length;
  const pending = approvals.filter((approval) => approval.status === "pending").length;

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 flex items-center border-t border-line bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
    >
      <SectionLink env="command" className={tab} activeClassName={tabActive}>
        <Home className="size-5" aria-hidden /> Home
      </SectionLink>
      <SectionLink env="intelligence" className={tab} activeClassName={tabActive}>
        <MessagesSquare className="size-5" aria-hidden /> Chat
      </SectionLink>
      <VoiceSheet />
      <SectionLink env="automation" section="missions" className={tab} activeClassName={tabActive}>
        <span className="relative">
          <Target className={cn("size-5", running > 0 && "text-primary")} aria-hidden />
          {running > 0 ? (
            <span className="absolute -top-1 -right-2 rounded-full bg-primary px-1 text-[9px] text-primary-foreground">
              {running}
            </span>
          ) : null}
        </span>
        Missions
      </SectionLink>
      <SectionLink env="command" section="approvals" className={tab} activeClassName={tabActive}>
        <span className="relative">
          <ShieldCheck className="size-5" aria-hidden />
          {pending > 0 ? (
            <span className="absolute -top-1 -right-2 rounded-full bg-primary px-1 text-[9px] text-primary-foreground">
              {pending}
            </span>
          ) : null}
        </span>
        Approvals
      </SectionLink>
    </nav>
  );
}
