import { useNavigate } from "@tanstack/react-router";
import { FlaskConical, Moon, PanelRight, Sun } from "lucide-react";
import { useEffect } from "react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { getCapability, SLASH_COMMANDS } from "@/lib/registry/commands";
import { ENVIRONMENTS } from "@/lib/registry/environments";
import { omni, useOmniState } from "@/lib/store/omni-store";

/** Global command palette and search. Reads the same registries as the composer. */
export function CommandPalette() {
  const { paletteOpen, prefs } = useOmniState();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        omni.setPalette(!paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen]);

  const go = (env: string, section: string | null) => {
    omni.setPalette(false);
    if (!section || section === "index") {
      if (env === "command") void navigate({ to: "/" });
      else void navigate({ to: "/$env", params: { env } });
    } else {
      void navigate({ to: "/$env/$section", params: { env, section } });
    }
  };

  return (
    <CommandDialog open={paletteOpen} onOpenChange={omni.setPalette}>
      <CommandInput placeholder="Search screens, commands and actions" />
      <CommandList>
        <CommandEmpty>Nothing matches. Try another word.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem
            onSelect={() => {
              omni.setPrefs({ demo: !prefs.demo });
              omni.setPalette(false);
            }}
          >
            <FlaskConical /> {prefs.demo ? "Turn off Demo mode" : "Turn on Demo mode"}
          </CommandItem>
          <CommandItem
            onSelect={() => {
              omni.setPrefs({ theme: prefs.theme === "dark" ? "light" : "dark" });
              omni.setPalette(false);
            }}
          >
            {prefs.theme === "dark" ? <Sun /> : <Moon />} Switch to{" "}
            {prefs.theme === "dark" ? "light" : "dark"} theme
          </CommandItem>
          <CommandItem
            onSelect={() => {
              omni.setPrefs({ inspectorOpen: !prefs.inspectorOpen });
              omni.setPalette(false);
            }}
          >
            <PanelRight /> Toggle inspector
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Commands">
          {SLASH_COMMANDS.map((entry) => {
            const capability = getCapability(entry.capabilityId);
            if (!capability) return null;
            return (
              <CommandItem
                key={entry.command}
                value={`${entry.command} ${capability.label} ${capability.summary}`}
                onSelect={() => go(capability.env, capability.section)}
              >
                <span className="w-24 shrink-0 font-mono text-xs text-primary">
                  {entry.command}
                </span>
                <span className="truncate">{capability.summary}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
        {ENVIRONMENTS.map((environment) => (
          <CommandGroup key={environment.id} heading={environment.name}>
            {environment.sections.map((section) => (
              <CommandItem
                key={section.featureId}
                value={`${environment.name} ${section.title} ${section.summary} ${section.featureId}`}
                onSelect={() => go(environment.id, section.id)}
              >
                <section.icon />
                <span className="truncate">{section.title}</span>
                <CommandShortcut>{section.featureId}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
