-- Requires authorized OS Places and Categories views named places and categories.
-- Bind country, west, south, east, north in that order from one reviewed region.
-- Project flags only, with the same extended aliases as overture-contacts.py.
with bounded as (
  select fsq_place_id, name, latitude, longitude, country, date_refreshed,
    fsq_category_ids, lower(trim(email)) as mailbox
  from places
  where country = $1 and longitude between $2 and $4 and latitude between $3 and $5
    and date_closed is null and coalesce(len(unresolved_flags), 0) = 0
    and fsq_place_id is not null and nullif(trim(name), '') is not null
), restaurants as (
  select distinct b.fsq_place_id
  from bounded b, unnest(b.fsq_category_ids) as f(category_id)
  join categories c using (category_id)
  where c.level2_category_id = '4d4b7105d754a06374d81259'
)
select fsq_place_id, name, latitude, longitude, country, date_refreshed,
  coalesce(
    len(mailbox) <= 254 and
    regexp_full_match(mailbox,
      '(info|hello|contact|office|reception|bookings|reservations|support|sales|team|enquiries|inquiries|booking|reservation|events|catering|restaurant|dining|general|enquiry|inquiry|customer[.]?service|service|kontakt|bonjour|accueil|resa|reservierung|hallo|enquire|contactus|mail)@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}') and
    split_part(mailbox, '@', 2) not in ('gmail.com','yahoo.com','outlook.com','hotmail.com','icloud.com'),
  false) as role_candidate
from bounded join restaurants using (fsq_place_id)
