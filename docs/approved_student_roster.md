# Approved Student Roster (`LEGIT-S3-XXX`)

| S/N | Full Name | Class | Gender | Registration Number |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Oladipupo Nifemi | SS3 | Female | `LEGIT-S3-148` |
| 2 | Adewuyi Winnifred | SS3 | Female | `LEGIT-S3-273` |
| 3 | Iheaneme Augusta | SS3 | Female | `LEGIT-S3-391` |
| 4 | Odetayo Anuoluwapo | SS3 | Male | `LEGIT-S3-416` |
| 5 | Emmanuel Israel | SS3 | Male | `LEGIT-S3-504` |
| 6 | Bamgbola Destiny | SS3 | Female | `LEGIT-S3-582` |
| 7 | Funsho-Akeju Diekololami | SS3 | Male | `LEGIT-S3-619` |
| 8 | Lawal Azeezat | SS3 | Female | `LEGIT-S3-675` |
| 9 | Ajose Deborah | SS3 | Female | `LEGIT-S3-730` |
| 10 | Ayodele Success | SS3 | Male | `LEGIT-S3-784` |
| 11 | Ganiyu Basit | SS3 | Male | `LEGIT-S3-812` |
| 12 | Adewumi Idowu | SS3 | Female | `LEGIT-S3-849` |
| 13 | Ogbu Shallom Best | SS3 | Female | `LEGIT-S3-893` |
| 14 | Akpan Glory | SS3 | Female | `LEGIT-S3-927` |
| 15 | Adewole Sijuade | SS3 | Male | `LEGIT-S3-951` |
| 16 | Adetunji Adedoyin | SS3 | Male | `LEGIT-S3-986` |

## Supabase SQL Insert Script

```sql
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
  ('LEGIT-S3-986', 'Adetunji Adedoyin', 'SS3', 'Male');
```