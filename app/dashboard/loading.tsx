import { GenericSkeleton } from "@/components/page-skeletons";

// Shown the instant a panel page is requested, until its data arrives.
export default function Loading() {
  return <GenericSkeleton />;
}
