'use client';

import { useState } from 'react';
import {
  Search, AlertTriangle, CheckCircle, Eye, Code, Mail,
  Copy, Check, Shield, TrendingUp, Smartphone, ExternalLink,
  Loader2, XCircle, Info, ChevronRight
} from 'lucide-react';

interface Issue {
  category: string;
  severity: string;
  title: string;
  description: string;
}

interface EmailVariation {
  type: string;
  label: string;
  subject: string;
  body: string;
}

interface ScanResult {
  url: string;
  businessName: string;
  issues: Issue[];
  totalIssues: number;
  accessibilityIssues: number;
  seoIssues: number;
  performanceIssues: number;
  emails: EmailVariation[];
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('direct');
  const [copiedEmail, setCopiedEmail] = useState('');
  const [copiedSubject, setCopiedSubject] = useState('');

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
        setActiveTab('direct');
      }
    } catch {
      setError('Failed to scan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    await navigator.clipboard.writeText(text);
    if (type === 'subject') {
      setCopiedSubject(activeTab);
      setTimeout(() => setCopiedSubject(''), 2000);
    } else {
      setCopiedEmail(activeTab);
      setTimeout(() => setCopiedEmail(''), 2000);
    }
  };

  const severityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />;
      default: return <Info className="w-4 h-4 text-blue-400 flex-shrink-0" />;
    }
  };

  const categoryIcon = (category: string) => {
    switch (category) {
      case 'accessibility': return <Eye className="w-5 h-5" />;
      case 'seo': return <TrendingUp className="w-5 h-5" />;
      case 'performance': return <Smartphone className="w-5 h-5" />;
      case 'security': return <Shield className="w-5 h-5" />;
      default: return <Code className="w-5 h-5" />;
    }
  };

  const activeEmail = result?.emails.find(e => e.type === activeTab);

  return (
    <main className="min-h-screen bg-[#0a1628] text-white">
      {/* Header */}
      <div className="border-b border-white/10">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="flex items-center gap-3 mb-1">
            <Mail className="w-6 h-6 text-[#469695]" />
            <h1 className="text-xl font-bold">Smart Outreach Generator</h1>
          </div>
          <p className="text-sm text-gray-400 ml-9">
            Scan a website. Get personalized cold emails with real issues to reference.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* URL Input */}
        <form onSubmit={handleScan} className="mb-8">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter a business website URL..."
                className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#469695] focus:ring-1 focus:ring-[#469695] transition-colors"
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="px-6 py-3 bg-[#469695] text-white font-medium rounded-lg hover:bg-[#3a7f7e] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Scan
                </>
              )}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3">
            <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <p className="text-red-300">{error}</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-[#469695] mx-auto mb-4" />
            <p className="text-gray-400">Scanning website and analyzing issues...</p>
            <p className="text-gray-500 text-sm mt-1">This usually takes 5-10 seconds</p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-8">
            {/* Summary Cards */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-lg font-semibold">{result.businessName}</h2>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-[#469695] transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span className="text-sm text-gray-400">Total Issues</span>
                  </div>
                  <p className="text-2xl font-bold">{result.totalIssues}</p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Eye className="w-4 h-4 text-red-400" />
                    <span className="text-sm text-gray-400">Accessibility</span>
                  </div>
                  <p className="text-2xl font-bold">{result.accessibilityIssues}</p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="w-4 h-4 text-blue-400" />
                    <span className="text-sm text-gray-400">SEO</span>
                  </div>
                  <p className="text-2xl font-bold">{result.seoIssues}</p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Shield className="w-4 h-4 text-purple-400" />
                    <span className="text-sm text-gray-400">Security/Mobile</span>
                  </div>
                  <p className="text-2xl font-bold">{result.performanceIssues}</p>
                </div>
              </div>
            </div>

            {/* Issues List */}
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                Issues Found
              </h3>
              <div className="space-y-2">
                {result.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    className="bg-white/5 border border-white/10 rounded-lg p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">{severityIcon(issue.severity)}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium">{issue.title}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-gray-400 flex items-center gap-1">
                            {categoryIcon(issue.category)}
                            {issue.category}
                          </span>
                        </div>
                        <p className="text-sm text-gray-400">{issue.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {result.issues.length === 0 && (
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <p className="text-green-300">No major issues detected. This site looks well-built.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Email Templates */}
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Mail className="w-5 h-5 text-[#469695]" />
                Outreach Emails
              </h3>

              {/* Tabs */}
              <div className="flex gap-1 mb-4 bg-white/5 p-1 rounded-lg w-fit">
                {result.emails.map((email) => (
                  <button
                    key={email.type}
                    onClick={() => setActiveTab(email.type)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === email.type
                        ? 'bg-[#469695] text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {email.label}
                  </button>
                ))}
              </div>

              {/* Active Email */}
              {activeEmail && (
                <div className="bg-white/5 border border-white/10 rounded-lg overflow-hidden">
                  {/* Subject */}
                  <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">Subject:</span>
                      <span className="text-sm font-medium">{activeEmail.subject}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(activeEmail.subject, 'subject')}
                      className="text-gray-500 hover:text-[#469695] transition-colors p-1"
                      title="Copy subject"
                    >
                      {copiedSubject === activeTab ? (
                        <Check className="w-4 h-4 text-green-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-4">
                    <pre className="text-sm text-gray-300 whitespace-pre-wrap font-sans leading-relaxed">
                      {activeEmail.body}
                    </pre>
                  </div>

                  {/* Copy Button */}
                  <div className="px-4 py-3 border-t border-white/10 flex justify-end">
                    <button
                      onClick={() => copyToClipboard(activeEmail.body, 'body')}
                      className="flex items-center gap-2 px-4 py-2 bg-[#469695] text-white text-sm font-medium rounded-lg hover:bg-[#3a7f7e] transition-colors"
                    >
                      {copiedEmail === activeTab ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy Email
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="text-center py-4 border-t border-white/10">
              <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                Built by Egmer Marketing
                <ChevronRight className="w-3 h-3" />
                <a
                  href="https://egmermarketing.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#469695] hover:underline"
                >
                  egmermarketing.com
                </a>
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
