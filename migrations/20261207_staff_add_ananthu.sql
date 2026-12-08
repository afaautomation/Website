-- Adds Ananthu Vijayan as the first card in the "Our Trainers" slider on our-story.html.
-- The slider shows the list saved in the admin (site_content, key 'kompetenzen_staff'), which replaces the
-- cards written in the page, so he has to be in that saved list. Run once in the Supabase SQL editor.
-- Safe to re-run: it does nothing if he is already in the list, or if no list has been saved yet
-- (then the page's own cards are shown, and he is already one of them).
update public.site_content
set value = jsonb_set(
  value,
  '{staff}',
  jsonb_build_array(jsonb_build_object(
    'name', 'Ananthu Vijayan',
    'title', 'Communication Trainer · Language & Communication Coach',
    'badge', 'Communication',
    'photo', 'Ananthu.webp',
    'photoPath', '',
    'bio', 'Former Assistant Professor of English with 5+ years of training and 1,000+ students trained. Combines academic depth with practical coaching to sharpen English, communication and interview skills.'
  )) || coalesce(value->'staff', '[]'::jsonb)
)
where key = 'kompetenzen_staff'
  and jsonb_typeof(value->'staff') = 'array'
  and not exists (
    select 1 from jsonb_array_elements(value->'staff') p where p->>'name' = 'Ananthu Vijayan'
  );
