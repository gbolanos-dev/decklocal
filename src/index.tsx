import { definePlugin } from "@decky/api";
import { PanelSection, PanelSectionRow } from "@decky/ui";
import { FaGamepad } from "react-icons/fa";

export default definePlugin(() => ({
  name: "DeckLocal",
  icon: <FaGamepad />,
  content: (
    <PanelSection title="DeckLocal">
      <PanelSectionRow>Development build. Carousel filtering is not active yet.</PanelSectionRow>
    </PanelSection>
  ),
}));
