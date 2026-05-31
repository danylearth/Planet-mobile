import { MissionCanvasRedirectClient } from "./redirect-client";

export function generateStaticParams() {
  // Known mission IDs for static export; dynamic missions use /canvas route
  return [{ id: "m1" }, { id: "m2" }, { id: "m3" }];
}

export default function MissionCanvasPage({ params }: { params: { id: string } }) {
  return <MissionCanvasRedirectClient id={params.id} />;
}
