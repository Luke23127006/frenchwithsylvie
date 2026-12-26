-- Synthetic local development and E2E seed data (no real PII or production URLs).
-- All seeded accounts share the local development password: "123456"

INSERT INTO public.users (id, username, password_hash, full_name, role, state)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'sylvie',
    '$2b$10$lfSVx4MMvfwN5eMWHv33aO/jnqlhoj.X2qOehvWGt6npn6ol8Rg4y',
    'Sylvie Dupont',
    'teacher',
    'COMPLETED'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'luke',
    '$2b$10$lfSVx4MMvfwN5eMWHv33aO/jnqlhoj.X2qOehvWGt6npn6ol8Rg4y',
    'Luke Test',
    'student',
    'COMPLETED'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'phuonganh',
    '$2b$10$lfSVx4MMvfwN5eMWHv33aO/jnqlhoj.X2qOehvWGt6npn6ol8Rg4y',
    'Phuong Anh Test',
    'student',
    'COMPLETED'
  )
ON CONFLICT (username) DO NOTHING;

INSERT INTO public.assignments (id, title, created_by, is_hidden, submission_format)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Sample Lesson 1: Les Verbes en -er',
    '11111111-1111-4111-8111-111111111111',
    false,
    'BOTH'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.assignment_assignees (assignment_id, student_id)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333')
ON CONFLICT (assignment_id, student_id) DO NOTHING;
