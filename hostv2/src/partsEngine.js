// The engine's lead for a part page (lib/partPath): its step is the one lit,
// and its button is the page's button. Shared by every part page file
// (PartsKitV2 and the Wave 2 pages), so each reads the lead the same way.
export const led = (engine) => (engine && engine.lead ? { engine: { step: engine.lead.step, label: engine.lead.label } } : undefined);
export const engineGo = (engine) => (engine && engine.lead ? { engine: engine.lead.go } : {});
