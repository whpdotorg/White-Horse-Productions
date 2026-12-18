import React, {useState} from 'react';
import {Check, Copy, Download, MailCheck} from 'lucide-react';
import type {EmailConfirmation} from '../types.ts';

interface EmailConfirmationCardProps {
  confirmation: EmailConfirmation;
  title?: string;
}

export const EmailConfirmationCard: React.FC<EmailConfirmationCardProps> = ({
  confirmation,
  title = 'Automated Email Confirmation Dispatched',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(confirmation.textBody);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadEml = () => {
    const emlContent = [
      `From: ${confirmation.from}`,
      `To: ${confirmation.to}`,
      `Subject: ${confirmation.subject}`,
      `Date: ${new Date(confirmation.sentAt).toUTCString()}`,
      `Message-ID: ${confirmation.messageId}`,
      `Content-Type: text/plain; charset=utf-8`,
      '',
      confirmation.textBody,
    ].join('\r\n');

    const blob = new Blob([emlContent], {type: 'message/rfc822;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${confirmation.reference}-confirmation.eml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-[#D4AF37]/40 bg-gradient-to-b from-[#0f182e] to-[#080d1a] p-6 shadow-[0_20px_50px_-24px_rgba(212,175,55,0.22)]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1d2b48] pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E7C65A]">
            <MailCheck className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              {title}
            </h3>
            <p className="mt-1 text-xs text-[#A3B1C6]">{confirmation.slaWindow}</p>
          </div>
        </div>

        <div className="text-right">
          <span className="block text-xs text-[#6C7C96]">Confirmation Code</span>
          <span className="font-mono text-sm font-medium text-[#E7C65A] tabular-nums">
            {confirmation.reference}
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-2 text-xs text-[#A3B1C6] sm:grid-cols-2">
        <div>
          <span className="text-[#6C7C96]">To: </span>
          <span className="text-[#F4F6FA]">{confirmation.to}</span>
        </div>
        <div>
          <span className="text-[#6C7C96]">From: </span>
          <span className="text-[#F4F6FA]">{confirmation.from}</span>
        </div>
        <div className="sm:col-span-2">
          <span className="text-[#6C7C96]">Subject: </span>
          <span className="font-medium text-[#F4F6FA]">{confirmation.subject}</span>
        </div>
      </div>

      <pre className="mt-4 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#1b2844] bg-[#060911] p-4 font-sans text-sm leading-relaxed text-[#CBD5E1]">
        {confirmation.textBody}
      </pre>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-xs text-[#6C7C96] tabular-nums">
          Dispatched {new Date(confirmation.sentAt).toLocaleString()}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#10192e] px-4 py-2 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#E7C65A]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Text' : 'Copy Email'}
          </button>
          <button
            type="button"
            onClick={handleDownloadEml}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2 text-xs font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download Receipt
          </button>
        </div>
      </div>
    </div>
  );
};
