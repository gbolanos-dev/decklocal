import { definePlugin, routerHook } from "@decky/api";
import { afterPatch, ButtonItem, Navigation, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { useSyncExternalStore } from "react";
import { FaGamepad } from "react-icons/fa";
import { Controller } from "./controller.js";
import { installHomeFilter, type HomeEnvironment } from "./homePatch.js";

const logError = (message: string, error: unknown) => console.error(`[DeckLocal] ${message}`, error);

function Settings({ controller }: { controller: Controller }) {
  const { enabled, error, storageWarning } = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  return <PanelSection title="Home carousel">
    <PanelSectionRow>
      <ToggleField
        label="Only show installed games"
        description="Show games installed on this Deck, including microSD."
        checked={enabled}
        onChange={controller.setEnabled}
      />
    </PanelSectionRow>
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
    // Access inside the guarded methods: obtaining localStorage can itself throw.
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  }, onFailure => {
    const stores = window as unknown as Pick<HomeEnvironment, "appStore" | "collectionStore">;
    return installHomeFilter({
      router: routerHook, afterPatch,
      appStore: stores.appStore,
      collectionStore: stores.collectionStore,
      emptyState: <EmptyCarousel />, logError,
    }, onFailure);
  }, logError);
  controller.start();
  console.info("[DeckLocal] Initialized (home carousel only)");
  return {
    name: "DeckLocal",
    icon: <FaGamepad />,
    content: <Settings controller={controller} />,
    onDismount() {
      controller.dispose();
      console.info("[DeckLocal] Unloaded");
    },
  };
});
