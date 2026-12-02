BEGIN;

-- Allow Student accounts while preserving existing Admin and Staff roles.
ALTER TABLE public.users
    DROP CONSTRAINT users_role_check;

ALTER TABLE public.users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('ADMIN', 'LIBRARY_STAFF', 'STUDENT'));

-- Link each Library Student account to one official Registrar Student ID.
CREATE TABLE public.student_accounts (
    user_id UUID PRIMARY KEY
        REFERENCES public.users(id) ON DELETE CASCADE,

    student_id VARCHAR(50) NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMIT;
