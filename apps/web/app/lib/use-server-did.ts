import { useRouteLoaderData } from "react-router";

import type { loader } from "@/app/root";

export const useServerDid = () =>
  useRouteLoaderData<typeof loader>("root")?.serverDid;
