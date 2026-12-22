-- Administrator verification of the records faculty submit.
ALTER TABLE achievements ADD COLUMN review_status VARCHAR(20) NOT NULL DEFAULT 'PENDING';
ALTER TABLE achievements ADD COLUMN review_remarks VARCHAR(1000);
ALTER TABLE achievements ADD COLUMN reviewed_at TIMESTAMP;

ALTER TABLE grants ADD COLUMN review_status VARCHAR(20) NOT NULL DEFAULT 'PENDING';
ALTER TABLE grants ADD COLUMN review_remarks VARCHAR(1000);
ALTER TABLE grants ADD COLUMN reviewed_at TIMESTAMP;

ALTER TABLE development_activities ADD COLUMN review_status VARCHAR(20) NOT NULL DEFAULT 'PENDING';
ALTER TABLE development_activities ADD COLUMN review_remarks VARCHAR(1000);
ALTER TABLE development_activities ADD COLUMN reviewed_at TIMESTAMP;

ALTER TABLE society_records ADD COLUMN review_status VARCHAR(20) NOT NULL DEFAULT 'PENDING';
ALTER TABLE society_records ADD COLUMN review_remarks VARCHAR(1000);
ALTER TABLE society_records ADD COLUMN reviewed_at TIMESTAMP;

ALTER TABLE societies ADD COLUMN establishment_review_status VARCHAR(20) NOT NULL DEFAULT 'PENDING';
ALTER TABLE societies ADD COLUMN establishment_review_remarks VARCHAR(1000);
ALTER TABLE societies ADD COLUMN establishment_reviewed_at TIMESTAMP;
