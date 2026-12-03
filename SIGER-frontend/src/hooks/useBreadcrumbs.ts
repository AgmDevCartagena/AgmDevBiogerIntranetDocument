import { useMemo } from 'react';

export interface BreadcrumbItem {
  label: string;
  path: string;
}

export function useBreadcrumbs(
  labelAndPaths: Array<[label: string, path: string]>,
): BreadcrumbItem[] {
  return useMemo(() => {
    const breadcrumbs: BreadcrumbItem[] = [{ label: 'GAN DYNAMIC', path: '/' }];

    labelAndPaths.forEach(([label, path]) => {
      breadcrumbs.push({ label, path });
    });

    return breadcrumbs;
  }, [labelAndPaths]);
}
