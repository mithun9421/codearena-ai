import Link from 'next/link';
import { Code2, Zap, Trophy, Brain } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] px-4 py-16">
      {/* Hero */}
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="flex items-center justify-center gap-3 mb-6">
          <Code2 className="w-12 h-12 text-brand-500" />
          <h1 className="text-5xl font-bold text-white">CodeArena AI</h1>
        </div>
        <p className="text-xl text-dark-300 mb-8">
          Practice coding problems, compete in contests, and master algorithms with AI-powered guidance.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            href="/problems"
            className="px-6 py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors"
          >
            Start Practicing
          </Link>
          <Link
            href="/signup"
            className="px-6 py-3 border border-dark-500 text-dark-200 font-semibold rounded-lg hover:border-brand-500 hover:text-white transition-colors"
          >
            Create Account
          </Link>
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
        {[
          {
            icon: Code2,
            color: 'text-blue-400',
            bg: 'bg-blue-500/10',
            title: 'Multi-Language Support',
            desc: 'Code in Python, Java, C, C++, and JavaScript with real execution.',
          },
          {
            icon: Brain,
            color: 'text-purple-400',
            bg: 'bg-purple-500/10',
            title: 'AI-Powered Hints',
            desc: 'Get conceptual hints and algorithm evaluations without spoiling solutions.',
          },
          {
            icon: Trophy,
            color: 'text-yellow-400',
            bg: 'bg-yellow-500/10',
            title: 'Contest System',
            desc: 'Host and join coding competitions with live leaderboards.',
          },
        ].map(({ icon: Icon, color, bg, title, desc }) => (
          <div key={title} className="bg-dark-800 border border-dark-600 rounded-xl p-6">
            <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center mb-4`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <h3 className="text-white font-semibold mb-2">{title}</h3>
            <p className="text-dark-300 text-sm">{desc}</p>
          </div>
        ))}
      </div>

      {/* Supported languages */}
      <div className="mt-12 text-center">
        <p className="text-dark-400 text-sm mb-3">Supported Languages</p>
        <div className="flex items-center gap-3 justify-center flex-wrap">
          {['Python', 'Java', 'C', 'C++', 'JavaScript'].map((lang) => (
            <span
              key={lang}
              className="px-3 py-1 bg-dark-700 text-dark-200 text-sm rounded-full font-mono"
            >
              {lang}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
