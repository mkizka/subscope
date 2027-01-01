import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router";

export function useReloadTimeline() {
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  return () => {
    if (pathname !== "/") return;
    window.scrollTo({ top: 0 });
    for (const key of ["timeline", "local-timeline"]) {
      const filters = { queryKey: [key], type: "active" } as const;
      queryClient.setQueriesData<InfiniteData<unknown>>(
        filters,
        (data) =>
          data && {
            pages: data.pages.slice(0, 1),
            pageParams: data.pageParams.slice(0, 1),
          },
      );
      void queryClient.refetchQueries(filters);
    }
  };
}
