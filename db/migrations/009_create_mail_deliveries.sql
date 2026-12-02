CREATE TABLE mail_deliveries
(
    invitation_id UUID        PRIMARY KEY,
    message_id    TEXT        NOT NULL,
    sent_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
