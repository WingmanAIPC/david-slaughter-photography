import type { Metadata } from "next";
import { ExploreView } from "./explore-view";
import { archiveClusters, totalPhotos } from "@/lib/photos";

export const metadata: Metadata = {
  title: "The Archive",
  description: "Wander through David Slaughter's work — sports, weddings, events, music, theater, portraits and more.",
};

export default function ExplorePage() {
  return <ExploreView clusters={archiveClusters()} total={totalPhotos} />;
}
