/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, ReactNode } from 'react';

export interface BreadcrumbItem {
  label: string;
  path: string;
}

interface BreadcrumbContextType {
  breadcrumbs: BreadcrumbItem[];
  setBreadcrumbs: (breadcrumbs: Array<[label: string, path: string]>) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextType | undefined>(
  undefined,
);

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [breadcrumbs, setBreadcrumbs] = useState<
    Array<[label: string, path: string]>
  >([]);

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'GAN DYNAMIC', path: '/' },
    ...breadcrumbs.map(([label, path]) => ({ label, path })),
  ];

  return (
    <BreadcrumbContext.Provider
      value={{ breadcrumbs: breadcrumbItems, setBreadcrumbs }}
    >
      {children}
    </BreadcrumbContext.Provider>
  );
}

const noop: BreadcrumbContextType = {
  breadcrumbs: [],
  setBreadcrumbs: () => {},
};

export function useBreadcrumb() {
  return useContext(BreadcrumbContext) ?? noop;
}
