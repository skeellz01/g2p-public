create table public.gig_posts (
 space text not null, gig uuid not null, seq bigint generated always as identity,
 author text not null, request uuid not null, body text not null check(length(body)<=1200),
 category text not null check(category in ('message','evidence')),
 photo bytea check(octet_length(photo)<=98304), sent bigint not null,
 primary key(space,gig,seq), unique(space,author,request),
 foreign key(space,gig) references public.gigs on delete cascade,
 foreign key(space,author) references public.people on delete cascade
);
create table public.gig_cursors (
 space text, gig uuid, owner_id text, last_seen bigint not null,
 primary key(space,gig,owner_id), foreign key(space,gig) references public.gigs on delete cascade,
 foreign key(space,owner_id) references public.people on delete cascade
);
create table public.cash_events (
 space text, owner_id text, request uuid, kind text not null check(kind in ('Deposit','Withdrawal','Earnings')),
 gig uuid, kobo bigint not null check(kobo>0), fee bigint not null check(fee between 0 and kobo),
 status text not null check(status in ('Queued','Paid','Cancelled')), created bigint not null,
 primary key(space,owner_id,request),foreign key(space,owner_id) references public.people on delete cascade,
 foreign key(space,gig) references public.gigs on delete cascade
);
create unique index one_cashout on public.cash_events(space,gig) where kind='Earnings' and status!='Cancelled';
create table public.member_settings (
 space text, owner_id text, prefs jsonb not null, primary key(space,owner_id),
 foreign key(space,owner_id) references public.people on delete cascade
);
create table public.incidents (
 space text, owner_id text, request uuid, subject text not null, reason text not null, created bigint not null,
 primary key(space,owner_id,request), foreign key(space,owner_id) references public.people on delete cascade,
 foreign key(space,subject) references public.people on delete cascade
);
do $$
declare t text;
begin
 foreach t in array array['gig_posts','gig_cursors','cash_events','member_settings','incidents'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
 execute format('create policy server_only on public.%I for all to service_role using (current_user = ''service_role'') with check (current_user = ''service_role'')',t);
 end loop;
end $$;
