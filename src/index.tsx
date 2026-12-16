import { definePlugin, routerHook } from "@decky/api";
import { afterPatch, ButtonItem, DropdownItem, Navigation, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { useSyncExternalStore } from "react";
import { Logo } from "./logo.js";
import { Controller } from "./controller.js";
import { installHomeFilter, type HomeEnvironment } from "./homePatch.js";
import type { FilterMode } from "./filter.js";

const MODE_OPTIONS: { data: FilterMode; label: string }[] = [
  { data: "installed", label: "Not installed on this Deck" },
  { data: "remote-only", label: "Installed only on another PC" },
];

const logError = (message: string, error: unknown) => console.error(`[DeckLocal] ${message}`, error);

function Settings({ controller }: { controller: Controller }) {
  const { enabled, mode, error, storageWarning } = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  return <PanelSection title="Home carousel">
    <PanelSectionRow>
      <ToggleField
        label="Filter home carousel"
        description="Collections and Remote Play are unchanged."
        checked={enabled}
        onChange={controller.setEnabled}
      />
    </PanelSectionRow>
    {enabled && <PanelSectionRow>
      <DropdownItem
        label="Hide games"
        rgOptions={MODE_OPTIONS}
        selectedOption={mode}
        onChange={option => controller.setMode(option.data as FilterMode)}
      />
    </PanelSectionRow>}
    {error && <PanelSectionRow><div role="alert">{error}</div></PanelSectionRow>}
    {storageWarning && <PanelSectionRow><div role="status">{storageWarning}</div></PanelSectionRow>}
  </PanelSection>;
}

function EmptyCarousel() {
  return <div style={{ padding: "24px" }}>
    <PanelSection title="No locally installed games in this carousel">
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => Navigation.Navigate("/library")}>Open Library</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  </div>;
}

export default definePlugin(() => {
  const controller = new Controller({
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  }, (onFailure, mode) => {
    const stores = window as unknown as Pick<HomeEnvironment, "appStore" | "collectionStore">;
    return installHomeFilter({
      router: routerHook, afterPatch,
      appStore: stores.appStore,
      collectionStore: stores.collectionStore,
      mode,
      emptyState: <EmptyCarousel />, logError,
    }, onFailure);
  }, logError);
  controller.start();
  console.info("[DeckLocal] Initialized (home carousel only)");
  return {
    name: "DeckLocal",
    icon: <Logo />,
    content: <Settings controller={controller} />,
    onDismount() {
      controller.dispose();
      console.info("[DeckLocal] Unloaded");
    },
  };
});
