import React from 'react';
import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="max-w-3xl mx-auto py-16 px-4">
      <Link href="/" className="text-red-600 font-bold mb-8 block">&larr; Back to Home</Link>
      <h1 className="text-3xl font-bold mb-6">Terms of Service</h1>
      <div className="prose prose-red">
        <p>Last updated: October 2023</p>
        <p>Welcome to Kebetube. By accessing or using our website, you agree to be bound by these terms.</p>
        <h2>1. Use of Service</h2>
        <p>Kebetube is a curation platform. We do not host video content. All videos are embedded from third-party platforms like YouTube.</p>
        <h2>2. Content</h2>
        <p>The context and descriptions provided are for educational and entertainment purposes.</p>
        <h2>3. Disclaimer</h2>
        <p>We are not responsible for the content of external sites.</p>
      </div>
    </main>
  );
}
