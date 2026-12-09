import { createFileRoute } from "@tanstack/react-router";
import { Storefront } from '@/components/marketplace/storefront';
import { catalogQuery } from '@/lib/catalog-query';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute("/")({
  head: () => pageHead('سريانا كادو — هدايا إلى سوريا', 'اختر المحافظة والمدينة ثم هديتك من أقسام سريانا كادو الأصلية.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  component: Storefront,
});
