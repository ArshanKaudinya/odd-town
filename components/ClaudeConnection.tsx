import { PRODUCT } from "@/lib/product";

/** Both of these Claude pages open the form for a new connector, filled in. Claude still asks before adding it. */
const CLAUDE_PAGES = { person: "customize/connectors", organization: "admin-settings/connectors" };

const addLink = (page: keyof typeof CLAUDE_PAGES, address: string) =>
  `https://claude.ai/${CLAUDE_PAGES[page]}?${new URLSearchParams({ modal: "add-custom-connector", connectorName: PRODUCT.name, connectorUrl: address })}`;

export const ClaudeConnection = ({ address }: { address: string }) => (
  <section className="ot-connect" aria-labelledby="claude">
    <h2 id="claude" className="ot-head">Use your own Claude</h2>
    <p className="ot-soft">Your Claude writes the script with you. {PRODUCT.name} plans the shots, records the voice and draws it, and the reel lands in your account. Once it is added, tell Claude what the reel should be about.</p>
    <a className="ot-btn" href={addLink("person", address)} target="_blank" rel="noreferrer">Add to Claude</a>
    <p className="ot-small ot-soft">On a Team or Enterprise plan, only an owner can add it, and it is then offered to everyone in the organization. <a href={addLink("organization", address)} target="_blank" rel="noreferrer">Add it as an owner</a>, or use a personal Claude account, which can be a free one.</p>
    <p className="ot-small ot-soft">If Claude opens without asking about {PRODUCT.name}, choose Add, then Add custom connector, and paste <b>{address}</b></p>
  </section>
);
