import { Suspense } from "react";

import PageContent from "./page-content";

export default function Page() {
  return (
    <Suspense fallback={<div>Cargando...</div>}>
      <PageContent />
    </Suspense>
  );
}
