import { ProcessingStatus } from '../services/content-service';

interface Props {
  status: ProcessingStatus;
  size?: 'sm' | 'lg';
}

const CONFIG: Record<ProcessingStatus, {
  label: string;
  description: string;
  containerClass: string;
  iconClass: string;
  icon: React.ReactNode;
}> = {
  pending: {
    label: 'Queued',
    description: 'Waiting to be processed',
    containerClass: 'bg-gray-100 text-gray-600 border-gray-200',
    iconClass: 'text-gray-400',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
  processing: {
    label: 'Processing',
    description: 'Extracting and analysing content',
    containerClass: 'bg-blue-50 text-[#023e8a] border-blue-200',
    iconClass: 'text-[#023e8a] animate-spin',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" d="M12 2a10 10 0 1 0 10 10" />
      </svg>
    ),
  },
  completed: {
    label: 'Ready',
    description: 'Processing complete',
    containerClass: 'bg-green-50 text-green-700 border-green-200',
    iconClass: 'text-green-600',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6L9 17l-5-5" />
      </svg>
    ),
  },
  failed: {
    label: 'Failed',
    description: 'Processing encountered an error',
    containerClass: 'bg-red-50 text-red-700 border-red-200',
    iconClass: 'text-red-500',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    ),
  },
};

export default function ProcessingStatusBadge({ status, size = 'sm' }: Props) {
  const c = CONFIG[status];

  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${c.containerClass}`}>
        <span className={`w-3.5 h-3.5 flex-shrink-0 ${c.iconClass}`}>{c.icon}</span>
        {c.label}
      </span>
    );
  }

  // lg — full card-style badge with description
  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border ${c.containerClass}`}>
      <span className={`w-6 h-6 flex-shrink-0 mt-0.5 ${c.iconClass}`}>{c.icon}</span>
      <div>
        <p className="font-semibold text-sm">{c.label}</p>
        <p className="text-xs opacity-75 mt-0.5">{c.description}</p>
      </div>
    </div>
  );
}
