BEGIN;

CREATE TABLE public.borrow_requests (
    request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(50) NOT NULL
        REFERENCES public.student_accounts(student_id)
        ON DELETE CASCADE,
    book_id VARCHAR(20) NOT NULL
        REFERENCES public.books(book_id)
        ON DELETE RESTRICT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
    requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_by UUID
        REFERENCES public.users(id)
        ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    rejection_reason VARCHAR(500),
    loan_id VARCHAR(20) UNIQUE
        REFERENCES public.loans(loan_id)
        ON DELETE SET NULL
);

CREATE UNIQUE INDEX borrow_requests_one_pending_per_book
ON public.borrow_requests(student_id, book_id)
WHERE status = 'PENDING';

CREATE INDEX borrow_requests_student_history_idx
ON public.borrow_requests(student_id, requested_at DESC);

CREATE INDEX borrow_requests_status_idx
ON public.borrow_requests(status, requested_at DESC);

COMMIT;
