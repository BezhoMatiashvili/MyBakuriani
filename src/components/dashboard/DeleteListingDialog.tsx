"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type MutableRefObject,
} from "react";
import { useTranslations } from "next-intl";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Modal from "@/components/shared/Modal";
import { useRouter } from "@/i18n/navigation";
import {
  deleteWarnings,
  type DeleteImpact,
  type ListingKind,
} from "@/lib/listings/delete";
import { cn } from "@/lib/utils";

// Permanent listing delete (C64). One dialog per page; every card renders a
// DeleteListingButton that hands the page its listing.

export interface DeleteTarget {
  kind: ListingKind;
  id: string;
  title: string;
}

export function DeleteListingButton({
  onClick,
  className,
}: {
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}) {
  const t = useTranslations("DeleteListing");
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t("button")}
      title={t("button")}
      data-testid="delete-listing"
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-[#DC2626] transition-colors hover:bg-[#FEF2F2]",
        className,
      )}
    >
      <Trash2 className="size-4 shrink-0" />
    </button>
  );
}

/** `onDeleted` runs only after the server answers with the deleted id. */
export default function DeleteListingDialog({
  target,
  onClose,
  onDeleted,
}: {
  target: DeleteTarget | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const t = useTranslations("DeleteListing");
  // A ref, not state: the dialog must not close while a delete is in flight,
  // and a held Enter must not send a second one before a render.
  const busyRef = useRef(false);
  const requestClose = useCallback(() => {
    if (!busyRef.current) onClose();
  }, [onClose]);

  return (
    <Modal
      isOpen={target !== null}
      onClose={requestClose}
      title={t("title")}
      // Room under the buttons for the support launcher on a phone.
      bodyClassName="pb-[calc(6rem+env(safe-area-inset-bottom))]"
    >
      {target && (
        <DeleteBody
          key={target.id}
          target={target}
          busyRef={busyRef}
          onClose={requestClose}
          onDeleted={onDeleted}
        />
      )}
    </Modal>
  );
}

function DeleteBody({
  target,
  busyRef,
  onClose,
  onDeleted,
}: {
  target: DeleteTarget;
  busyRef: MutableRefObject<boolean>;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const t = useTranslations("DeleteListing");
  const router = useRouter();
  const url = `/api/listings/${target.kind}/${target.id}`;
  const [impact, setImpact] = useState<DeleteImpact | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // The safe choice gets focus, after the Modal's own first focus (timer 0).
  useEffect(() => {
    const timer = window.setTimeout(() => cancelRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let stale = false;
    setCheckFailed(false);
    (async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        const body = (await res.json()) as { impact?: DeleteImpact };
        if (!res.ok || !body.impact) throw new Error(String(res.status));
        if (!stale) setImpact(body.impact);
      } catch {
        if (!stale) setCheckFailed(true);
      }
    })();
    return () => {
      stale = true;
    };
  }, [url, attempt]);

  async function remove() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(url, { method: "DELETE" });
      const body = (await res.json()) as { deleted?: string };
      if (!res.ok || body.deleted !== target.id) {
        throw new Error(String(res.status));
      }
    } catch {
      busyRef.current = false;
      setBusy(false);
      setFailed(true);
      return;
    }
    busyRef.current = false;
    toast.success(t("done"));
    onDeleted(target.id);
    onClose();
    // The cabinet switcher and SMS access come from the server layout.
    router.refresh();
  }

  const warnings = impact ? deleteWarnings(impact) : [];

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="break-words text-[15px] font-bold text-[#0F172A]">
          {target.title}
        </p>
        <p className="text-[13px] font-medium text-[#64748B]">
          {t("irreversible")}
        </p>
      </div>

      {checkFailed ? (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-[13px] font-bold text-[#B91C1C]">
            {t("checkFailed")}
          </p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="min-h-11 rounded-xl border border-[#E2E8F0] px-4 text-[13px] font-bold text-[#2563EB]"
          >
            {t("retry")}
          </button>
        </div>
      ) : impact === null ? (
        <p className="flex items-center gap-2 text-[13px] font-medium text-[#64748B]">
          <Loader2 className="size-4 animate-spin" />
          {t("checking")}
        </p>
      ) : warnings.length > 0 ? (
        <ul className="space-y-1.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[13px] font-medium text-[#92400E]">
          {warnings.map((warning) => (
            <li key={warning.key}>
              {t(`warnings.${warning.key}`, { count: warning.count })}
            </li>
          ))}
        </ul>
      ) : null}

      {failed && (
        <p role="alert" className="text-[13px] font-bold text-[#B91C1C]">
          {t("failed")}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          ref={cancelRef}
          type="button"
          disabled={busy}
          onClick={onClose}
          className="min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-5 text-[13px] font-bold text-[#334155] disabled:opacity-50 sm:w-auto"
        >
          {t("cancel")}
        </button>
        <button
          type="button"
          // Not until the warnings are on screen.
          disabled={impact === null || checkFailed || busy}
          onClick={() => void remove()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 text-[13px] font-bold text-white hover:bg-[#B91C1C] disabled:opacity-50 sm:w-auto"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {t("confirm")}
        </button>
      </div>
    </div>
  );
}
