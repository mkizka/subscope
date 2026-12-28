import { useRouteLoaderData } from "react-router";

import type { loader } from "@/app/root";

export const useIsGuest = () =>
  useRouteLoaderData<typeof loader>("root")?.guest;
