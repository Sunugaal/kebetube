import React from 'react';
import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto py-16 px-4">
      <Link href="/" className="text-red-600 font-bold mb-8 block">&larr; Back to Home</Link>
      <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
      <div className="prose prose-red">
        <p>Last updated: October 2023</p>
        <p>Your privacy is important to us.</p>
        <h2>1. Data Collection</h2>
        <p>We do not collect personal data unless you voluntarily provide it (e.g., email for beta access). We store this locally in your browser or temporarily for the purpose requested.</p>
        <h2>2. Cookies</h2>
        <p>We use local storage to remember your preferences.</p>
        <h2>3. Third-Party Services</h2>
        <p>Embedded videos may use cookies from their respective providers (YouTube, etc.).</p>
      </div>
    </main>
  );
}
