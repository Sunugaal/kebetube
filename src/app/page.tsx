'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function LandingPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      // MVP: no backend yet, so the email stays in this browser only.
      // Replace with a real signup endpoint before launch.
      try {
        localStorage.setItem('beta_email', email);
      } catch {
        // Storage can be unavailable (private mode); the success state still shows.
      }
      setSubmitted(true);
    }
  };

  return (
    <main className="min-h-screen flex flex-col font-[family-name:var(--font-geist-sans)]">
      {/* Hero Section */}
      <section className="bg-red-600 text-white py-20 px-4 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
             {/* Abstract pattern placeholder */}
             <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M0 100 L100 0 L100 100 Z" fill="currentColor" />
             </svg>
        </div>

        <div className="relative z-10 max-w-2xl mx-auto">
            <div className="w-16 h-16 bg-white text-red-600 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-lg">
                <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
                   <path d="M8 5v14l11-7z" />
                </svg>
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold mb-4 tracking-tight">
            Kebetube
            </h1>
            <p className="text-xl md:text-2xl font-medium opacity-90 mb-8">
            Senegal trending, with context.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                    href="/app"
                    className="w-full sm:w-auto px-8 py-3 bg-white text-red-600 font-bold rounded-full hover:bg-gray-100 transition shadow-lg"
                >
                    Start Watching
                </Link>
                <a
                    href="#join"
                    className="w-full sm:w-auto px-8 py-3 bg-red-700 text-white border border-red-500 font-bold rounded-full hover:bg-red-800 transition"
                >
                    Join Beta
                </a>
            </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-8">
            <div className="text-center p-6 rounded-xl bg-gray-50">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                </div>
                <h3 className="text-lg font-bold mb-2">Trending Today</h3>
                <p className="text-gray-600">See what&apos;s viral in Dakar right now, curated by locals.</p>
            </div>
            <div className="text-center p-6 rounded-xl bg-gray-50">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                </div>
                <h3 className="text-lg font-bold mb-2">Cultural Context</h3>
                <p className="text-gray-600">Understand the slang, history, and inside jokes behind every video.</p>
            </div>
            <div className="text-center p-6 rounded-xl bg-gray-50">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" /></svg>
                </div>
                <h3 className="text-lg font-bold mb-2">X Reactions</h3>
                <p className="text-gray-600">The funniest tweets and comments from the Senegalese timeline.</p>
            </div>
        </div>
      </section>

      {/* Featured Creators */}
      <section className="py-16 px-4 bg-gray-50 border-t border-gray-200">
         <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-center mb-10">Featured Creators</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white p-4 rounded-xl shadow-sm text-center">
                        <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto mb-3"></div>
                        <div className="font-bold">Creator {i}</div>
                        <div className="text-xs text-gray-500">100K Followers</div>
                    </div>
                ))}
            </div>
         </div>
      </section>

      {/* Email Capture */}
      <section id="join" className="py-20 px-4 bg-white text-center">
         <div className="max-w-xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">Join the movement</h2>
            <p className="text-gray-600 mb-8">Get early access to the best Senegalese content curation platform.</p>

            {submitted ? (
                <div className="bg-green-100 text-green-700 p-4 rounded-lg animate-fade-in">
                    Thanks for joining! Diadieuf.
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
                    <input
                        type="email"
                        required
                        placeholder="Enter your email"
                        className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-red-600"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="px-8 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition"
                    >
                        Notify Me
                    </button>
                </form>
            )}
         </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10 px-4 border-t border-gray-800">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="font-bold text-white">Kebetube © 2024</div>
            <div className="flex space-x-6 text-sm">
                <Link href="/terms" className="hover:text-white">Terms</Link>
                <Link href="/privacy" className="hover:text-white">Privacy</Link>
                <Link href="#" className="hover:text-white">Contact</Link>
            </div>
        </div>
      </footer>
    </main>
  );
}
