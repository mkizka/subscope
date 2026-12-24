import { useRouteLoaderData } from "react-router";

import type { loader } from "@/app/root";

export const useServerHost = () =>
  useRouteLoaderData<typeof loader>("root")?.serverHost;
