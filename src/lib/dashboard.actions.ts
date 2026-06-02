import { createServerFn } from "@tanstack/react-start";

export const getDashboardReportAction = createServerFn({ method: "GET" }).handler(async () => {
  const { getDashboardReport } = await import("./dashboard.server");
  return getDashboardReport();
});
