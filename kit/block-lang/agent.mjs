// The UI SDK agent bridge, created before any component connects (import this first: ui-sdk.mjs does).
// Every control Block Lang draws is a UI SDK element, so window.uiAgent.snapshot() lists it and act() can drive it.
import { createAgent } from '@ui-sdk/web/agent';

if (!window.uiAgent) window.uiAgent = createAgent();
