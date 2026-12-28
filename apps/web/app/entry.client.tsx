import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

import { listenPopState, useIsSwiping } from "./lib/use-post-transition";

function App() {
  const swiping = useIsSwiping();
  return <HydratedRouter useTransitions={swiping ? false : undefined} />;
}

listenPopState();

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
