import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  Lock,
  MinusCircle,
} from 'lucide-react';
import {
  AssignmentStatus,
  PeerEvalStatus,
  SubmissionStatus,
} from '../../types/domain';

export function AssignmentStatusText({ status }: { status: AssignmentStatus }) {
  switch (status) {
    case AssignmentStatus.Draft:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 whitespace-nowrap">
          <FileEdit className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>ฉบับร่าง</span>
        </span>
      );
    case AssignmentStatus.Open:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>เปิดรับงาน</span>
        </span>
      );
    case AssignmentStatus.Closed:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>ปิดรับงานแล้ว</span>
        </span>
      );
    case AssignmentStatus.Published:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 whitespace-nowrap">
          <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>เปิดเผยคะแนนแล้ว</span>
        </span>
      );
  }
}

export function SubmissionStatusText({ status }: { status: SubmissionStatus }) {
  switch (status) {
    case SubmissionStatus.NotSubmitted:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 whitespace-nowrap">
          <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>ยังไม่ส่ง</span>
        </span>
      );
    case SubmissionStatus.SubmittedOnTime:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>ส่งตรงเวลา</span>
        </span>
      );
    case SubmissionStatus.SubmittedLate:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>ส่งช้า (Late)</span>
        </span>
      );
  }
}

export function PeerEvalStatusText({ status }: { status: PeerEvalStatus }) {
  switch (status) {
    case PeerEvalStatus.Pending:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>รอประเมิน</span>
        </span>
      );
    case PeerEvalStatus.Submitted:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>ส่งผลประเมินแล้ว</span>
        </span>
      );
    case PeerEvalStatus.Complete:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>ประเมินครบทุกคน</span>
        </span>
      );
  }
}
