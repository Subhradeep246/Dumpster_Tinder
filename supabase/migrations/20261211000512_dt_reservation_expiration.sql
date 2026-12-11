-- Release only expired Dumpster Tinder holds once per minute.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('dt-expire-holds','* * * * *','select public.dt_expire_holds()');
