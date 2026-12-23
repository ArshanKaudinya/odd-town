import { PRODUCT } from "@/lib/product";

/** Opens Claude with everything about the connector filled in. */
const addLink = (address: string) => `https://claude.ai/customize/connectors?${new URLSearchParams({ modal: "add-custom-connector", connectorName: PRODUCT.name, connectorUrl: address })}`;

export const ClaudeConnection = ({ address }: { address: string }) => (
  <section className="ot-connect" aria-labelledby="claude">
    <h2 id="claude" className="ot-head">Use your own Claude</h2>
    <p className="ot-soft">Your Claude writes the script with you. {PRODUCT.name} plans the shots, records the voice and draws it, and the reel lands in your account. Once it is added, tell Claude what the reel should be about.</p>
    <a className="ot-btn" href={addLink(address)} target="_blank" rel="noreferrer">Add to Claude</a>
    <p className="ot-small ot-soft">Adding it by hand? The address is <b>{address}</b></p>
  </section>
);
