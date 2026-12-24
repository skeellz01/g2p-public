create table public.markets (
 space text primary key, touched timestamptz not null default now()
);
create table public.people (
 space text references public.markets on delete cascade, id text, profile jsonb not null,
 primary key(space,id)
);
create table public.gigs (
 space text, id uuid, buyer text not null, worker text not null, detail jsonb not null,
 primary key(space,id), check(buyer<>worker),
 foreign key(space,buyer) references public.people on delete cascade,
 foreign key(space,worker) references public.people on delete cascade,
 check((detail->>'rate')::bigint > 0)
);
create index buyer_history on public.gigs(space,buyer);
create index worker_history on public.gigs(space,worker);
create unique index single_claim on public.gigs(space,worker) where detail->>'status' in ('Accepted','Funded','Travelling','Arrived','Ready','Working');
create table public.activity (
 space text, actor text, request uuid, happened timestamptz default clock_timestamp(),
 action text not null, gig uuid, primary key(space,actor,request),
 foreign key(space,actor) references public.people on delete cascade
);
create table public.transfers (
 space text, gig uuid, kind text, kobo bigint not null check(kobo>=0),
 primary key(space,gig,kind), foreign key(space,gig) references public.gigs on delete cascade
);
do $$
declare t text;
begin
 foreach t in array array['markets','people','gigs','activity','transfers'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
 execute format('create policy server_only on public.%I for all to service_role using (current_user = ''service_role'') with check (current_user = ''service_role'')',t);
 end loop;
end $$;
