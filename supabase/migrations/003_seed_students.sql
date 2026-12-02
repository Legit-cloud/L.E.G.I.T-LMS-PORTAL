-- 003 : approved SS3 roster (source: docs/approved_student_roster.md)
INSERT INTO students (reg_number, full_name, class_level, gender) VALUES
  ('LEGIT-S3-148', 'Oladipupo Nifemi', 'SS3', 'Female'),
  ('LEGIT-S3-273', 'Adewuyi Winnifred', 'SS3', 'Female'),
  ('LEGIT-S3-391', 'Iheaneme Augusta', 'SS3', 'Female'),
  ('LEGIT-S3-416', 'Odetayo Anuoluwapo', 'SS3', 'Male'),
  ('LEGIT-S3-504', 'Emmanuel Israel', 'SS3', 'Male'),
  ('LEGIT-S3-582', 'Bamgbola Destiny', 'SS3', 'Female'),
  ('LEGIT-S3-619', 'Funsho-Akeju Diekololami', 'SS3', 'Male'),
  ('LEGIT-S3-675', 'Lawal Azeezat', 'SS3', 'Female'),
  ('LEGIT-S3-730', 'Ajose Deborah', 'SS3', 'Female'),
  ('LEGIT-S3-784', 'Ayodele Success', 'SS3', 'Male'),
  ('LEGIT-S3-812', 'Ganiyu Basit', 'SS3', 'Male'),
  ('LEGIT-S3-849', 'Adewumi Idowu', 'SS3', 'Female'),
  ('LEGIT-S3-893', 'Ogbu Shallom Best', 'SS3', 'Female'),
  ('LEGIT-S3-927', 'Akpan Glory', 'SS3', 'Female'),
  ('LEGIT-S3-951', 'Adewole Sijuade', 'SS3', 'Male'),
  ('LEGIT-S3-986', 'Adetunji Adedoyin', 'SS3', 'Male')
on conflict (reg_number) do nothing;
