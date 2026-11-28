BEGIN;

CREATE TABLE IF NOT EXISTS public.return_requests (
    request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    student_id VARCHAR(50) NOT NULL
        REFERENCES public.student_accounts(student_id)
        ON DELETE CASCADE,

    loan_id VARCHAR(20) NOT NULL
        REFERENCES public.loans(loan_id)
        ON DELETE RESTRICT,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'APPROVED',
                'REJECTED',
                'CANCELLED'
            )
        ),

    requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    reviewed_by UUID
        REFERENCES public.users(id)
        ON DELETE SET NULL,

    reviewed_at TIMESTAMPTZ,

    rejection_reason VARCHAR(500)
);

-- Prevent duplicate pending return requests for the same loan.
CREATE UNIQUE INDEX IF NOT EXISTS return_requests_one_pending_per_loan
ON public.return_requests(loan_id)
WHERE status = 'PENDING';

-- Student request history.
CREATE INDEX IF NOT EXISTS return_requests_student_history_idx
ON public.return_requests(student_id, requested_at DESC);

-- Staff review queue.
CREATE INDEX IF NOT EXISTS return_requests_status_idx
ON public.return_requests(status, requested_at DESC);

COMMIT;