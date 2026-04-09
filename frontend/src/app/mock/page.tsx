'use client';

import { Suspense } from 'react';
import MockSetupContent from '@/components/MockSetup';

export default function MockPage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading...</div>}>
      <MockSetupContent />
    </Suspense>
  );
}
